import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { pbkdf2Sync, randomBytes } from 'node:crypto'
import { upsertRow } from '@payloadcms/drizzle'
import { buildVersionCollectionFields, getPayload, type CollectionSlug } from 'payload'

type SourceDocument = Record<string, unknown> & { _id: string }
type Revision = SourceDocument & {
  parent: string
  version: SourceDocument
  updatedAt: string
  latest?: boolean
}
type Snapshot = {
  format: 1
  collectedAt: string
  counts: Record<string, number>
  collections: Record<string, SourceDocument[]>
}

const collections = [
  'users',
  'media',
  'categories',
  'forms',
  'form-submissions',
  'payload-preferences',
  'staff',
  'partnerships',
  'pages',
  'posts',
  'services',
  'redirects',
  'search',
] as const satisfies readonly CollectionSlug[]
const versioned = ['pages', 'posts', 'services'] as const
const mongoNames: Partial<Record<CollectionSlug, string>> = { staff: 'staffs', search: 'searches' }

function documentData({ _id, __v, ...data }: SourceDocument) {
  return data
}

function requiredRootValues(slug: CollectionSlug, doc: SourceDocument) {
  switch (slug) {
    case 'users':
      return { email: doc.email }
    case 'categories':
    case 'forms':
      return { title: doc.title }
    case 'form-submissions':
      return { form: doc.form }
    case 'payload-preferences':
      return { key: doc.key }
    case 'staff':
      return { name: doc.name, media: doc.media, content: doc.content }
    default:
      return {}
  }
}

let step = 'Validate rehearsal snapshot'

async function main() {
  assert.notEqual(process.env.NODE_ENV, 'production', 'Run the rehearsal importer with local D1')
  assert.ok(
    !process.env.CLOUDFLARE_ENV,
    'Unset CLOUDFLARE_ENV before importing the local rehearsal',
  )
  const filename = process.argv[2]
  assert.ok(filename, 'Pass the path to a private rehearsal snapshot')
  const snapshot = JSON.parse(await readFile(filename, 'utf8')) as Snapshot
  assert.equal(snapshot.format, 1)
  const legacyFixturePassword = process.env.WIT_LEGACY_FIXTURE_PASSWORD
  if (legacyFixturePassword) {
    const user = snapshot.collections.users?.[0]
    assert.ok(user && String(user.email).endsWith('@example.invalid'))
    const salt = randomBytes(32).toString('hex')
    // Construct a disposable record in the deployed VPS Payload format.
    user.salt = salt
    user.hash = pbkdf2Sync(legacyFixturePassword, salt, 25_000, 512, 'sha256').toString('hex')
  }
  for (const [name, count] of Object.entries(snapshot.counts)) {
    assert.equal(snapshot.collections[name]?.length ?? 0, count, 'Unmapped or incomplete source collection ' + name)
  }

  const { default: config } = await import('../../src/payload.config')
  const payload = await getPayload({ config })
  const db = payload.db
  // The v3 Drizzle helper's type lists LibSQL and Postgres. D1 uses the same SQLite write path.
  const writer = db as unknown as Parameters<typeof upsertRow>[0]['adapter']

  // Require a freshly migrated database. A failed attempt is rerun with new local state.
  for (const slug of collections) {
    const count = await db.count({ collection: slug })
    assert.equal(count.totalDocs, 0, `Local ${slug} must be empty before import`)
  }
  for (const global of payload.config.globals) {
    assert.ok(
      !(await db.findGlobal({ slug: global.slug }))?.id,
      `Local ${global.slug} must be empty`,
    )
  }

  for (const slug of collections) {
    const docs = snapshot.collections[mongoNames[slug] || slug] || []
    step = 'Create ID rows for ' + slug
    // Insert parent IDs first so forward and circular relationships can resolve on the next pass.
    for (const doc of docs) {
      assert.match(doc._id, /^[a-f0-9]{24}$/)
      await db.create({
        collection: slug,
        customID: doc._id,
        data: requiredRootValues(slug, doc),
        returning: false,
      })
    }
  }

  for (const slug of collections) {
    const docs = snapshot.collections[mongoNames[slug] || slug] || []
    step = 'Import fields for ' + slug
    for (const doc of docs) {
      await db.updateOne({
        collection: slug,
        id: doc._id,
        data: documentData(doc),
        returning: false,
      })
    }
    const count = await db.count({ collection: slug })
    assert.equal(count.totalDocs, docs.length, `Imported ${slug} count`)
    console.log(`${slug}: ${docs.length}`)
  }

  for (const doc of snapshot.collections.globals || []) {
    const data = documentData(doc)
    const global = payload.globals.config.find(({ slug }) => slug === data.globalType)
    assert.ok(global, `Unrecognized global: ${data.globalType}`)
    const tableName = db.tableNameMap.get(global.slug.replaceAll('-', '_'))
    assert.ok(tableName, `Missing D1 table for ${global.slug}`)
    await upsertRow({
      adapter: writer,
      db: writer.drizzle,
      customID: doc._id,
      globalSlug: global.slug,
      fields: global.flattenedFields,
      tableName,
      data,
      operation: 'create',
      ignoreResult: true,
    })
  }

  for (const slug of versioned) {
    const revisions = (snapshot.collections[`_${slug}_versions`] || []) as Revision[]
    const tableName = db.tableNameMap.get(`_${slug}${db.versionsSuffix}`)
    assert.ok(tableName)
    const latest = new Map<string, Revision>()
    for (const revision of revisions) {
      const prior = latest.get(revision.parent)
      if (!prior || revision.updatedAt >= prior.updatedAt) latest.set(revision.parent, revision)
    }
    const fields = buildVersionCollectionFields(
      payload.config,
      payload.collections[slug].config,
      true,
    )
    for (const revision of revisions) {
      const data = documentData(revision)
      await upsertRow({
        adapter: writer,
        db: writer.drizzle,
        customID: revision._id,
        collectionSlug: slug,
        tableName,
        fields,
        data: { ...data, latest: revision.latest ?? latest.get(revision.parent) === revision },
        operation: 'create',
        ignoreResult: true,
      })
    }
    const result = await db.findVersions({ collection: slug, limit: 1 })
    assert.equal(result.totalDocs, revisions.length, `Imported ${slug} revision count`)
    console.log(`${slug} revisions: ${revisions.length}`)
  }

  const foreignKeys = await cloudflareForeignKeys()
  assert.equal(foreignKeys.length, 0, 'D1 foreign-key check')
  await db.destroy?.()
}

async function cloudflareForeignKeys() {
  const { getPlatformProxy } = await import('wrangler')
  const state = process.env.WIT_MIGRATION_STATE
  const proxy = await getPlatformProxy<CloudflareEnv>({
    remoteBindings: false,
    persist: state ? { path: join(state, 'v3') } : undefined,
  })
  try {
    return (await proxy.env.D1.prepare('PRAGMA foreign_key_check').all()).results
  } finally {
    await proxy.dispose()
  }
}

main().then(
  () => process.exit(0),
  (error: unknown) => {
    // Driver error messages may include complete SQL bind data from the private snapshot.
    const e = error as { name?: string; code?: string; cause?: { code?: string } }
    if (error instanceof assert.AssertionError) console.error(error.message)
    else {
      console.error('Import failed at', step, e.name, e.code ?? e.cause?.code ?? '')
      if (error instanceof Error && error.cause instanceof Error) {
        const constraint = error.cause.message.match(/(?:NOT NULL constraint failed|no such table): [A-Za-z0-9_.]+/)
        if (constraint) console.error(constraint[0])
      }
    }
    process.exit(1)
  },
)





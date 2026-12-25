import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { BSON } from 'mongodb'

type Snapshot = {
  database: string
  capturedAt: Date
  collections: Record<string, Record<string, unknown>[]>
  metadata: Record<string, unknown>
}

const readSnapshot = String.raw`
const { BSON, MongoClient } = require('mongodb')
;(async () => {
  const client = await new MongoClient(process.env.DATABASE_URI, { serverSelectionTimeoutMS: 8000 }).connect()
  try {
    const db = client.db()
    if (db.databaseName !== 'witelectrical') throw Error('Unexpected source database')
    const names = (await db.listCollections().toArray()).sort((a, b) => a.name.localeCompare(b.name))
    const collections = {}
    const metadata = {}
    for (const item of names) {
      if (item.type !== 'collection') throw Error('Unexpected source collection type')
      metadata[item.name] = { options: item.options, indexes: await db.collection(item.name).indexes() }
    }
    const capturedAt = new Date()
    await client.withSession({ snapshot: true }, async (session) => {
      for (const { name } of names) {
        collections[name] = await db.collection(name).find({}, { session }).sort({ _id: 1 }).toArray()
      }
    })
    process.stdout.write(BSON.EJSON.stringify({ database: db.databaseName, capturedAt, collections, metadata }, { relaxed: false }))
  } finally {
    await client.close()
  }
})().catch(() => { process.exitCode = 1 })
`

const runtimeCollections = new Set(['payload-locked-documents'])

function applicationFingerprints(snapshot: Snapshot) {
  return Object.fromEntries(
    Object.entries(snapshot.collections)
      .filter(([name]) => !runtimeCollections.has(name))
      .map(([name, docs]) => {
        const payload =
          name === 'users'
            ? docs.map(
                ({
                  sessions,
                  resetPasswordToken,
                  resetPasswordExpiration,
                  loginAttempts,
                  lockUntil,
                  updatedAt,
                  ...doc
                }) => doc,
              )
            : docs
        return [
          name,
          createHash('sha256')
            .update(BSON.EJSON.stringify(payload, { relaxed: false }))
            .digest('hex'),
        ]
      }),
  )
}

function main() {
  const [mode, output] = process.argv.slice(2)
  assert.ok(
    (mode === '--capture' || mode === '--verify') && output,
    'Pass --capture or --verify and a private snapshot path',
  )
  const raw = execFileSync(
    'ssh',
    [
      '-o',
      'BatchMode=yes',
      '-o',
      'StrictHostKeyChecking=yes',
      '-o',
      'ConnectTimeout=7',
      'root@178.105.158.232',
      'docker exec -i wit-electrical-app-1 node',
    ],
    { input: readSnapshot, stdio: ['pipe', 'pipe', 'ignore'], maxBuffer: 64 * 1024 * 1024 },
  )
  const snapshot = BSON.EJSON.parse(raw.toString(), { relaxed: false }) as Snapshot
  assert.equal(snapshot.database, 'witelectrical')

  if (mode === '--verify') {
    const previous = BSON.EJSON.parse(readFileSync(output, 'utf8'), { relaxed: false }) as Snapshot
    const frozen = applicationFingerprints(previous)
    const current = applicationFingerprints(snapshot)
    const names = new Set([...Object.keys(frozen), ...Object.keys(current)])
    const drift = [...names].filter((name) => frozen[name] !== current[name])
    if (drift.length)
      throw new Error(`Source changed after the cutover snapshot in ${drift.join(', ')}`)
    console.log('Source application and credential fingerprints match the backup.')
    return
  }

  writeFileSync(output, raw, { mode: 0o600, flag: 'wx' })
  assert.ok(readFileSync(output).equals(raw), 'Source backup read-back mismatch')
  console.log(
    JSON.stringify({
      capturedAt: snapshot.capturedAt,
      counts: Object.fromEntries(
        Object.entries(snapshot.collections).map(([name, docs]) => [name, docs.length]),
      ),
      sha256: createHash('sha256').update(raw).digest('hex'),
    }),
  )
}

try {
  main()
} catch (error: unknown) {
  const message =
    error instanceof Error && error.message.startsWith('Source changed after')
      ? error.message
      : 'The scoped MongoDB cutover backup or verification failed.'
  console.error(message)
  process.exitCode = 1
}


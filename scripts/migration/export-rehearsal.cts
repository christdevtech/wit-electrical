import type { Collection, Document, MongoClient as Client } from 'mongodb'

const { MongoClient } = require('mongodb') as typeof import('mongodb')

const rehearsalCollections = new Set([
  'pages',
  'posts',
  'services',
  'media',
  'categories',
  'staffs',
  'partnerships',
  'forms',
  'form-submissions',
  'payload-preferences',
  'redirects',
  'searches',
  'globals',
  '_pages_versions',
  '_posts_versions',
  '_services_versions',
])

async function main() {
  const uri = process.env.DATABASE_URI
  if (!uri) throw new Error('The source container did not supply DATABASE_URI')

  const client: Client = new MongoClient(uri, { serverSelectionTimeoutMS: 8_000 })
  try {
    await client.connect()
    const db = client.db()
    if (db.databaseName !== 'witelectrical') throw new Error('Unexpected source database')

    const list = await db.listCollections({}, { nameOnly: true }).toArray()
    const collectedAt = new Date().toISOString()
    const collections: Record<string, Document[]> = {}
    const counts: Record<string, number> = {}
    // MongoDB snapshot sessions make the reads agree even if the live site is serving writes.
    await client.withSession({ snapshot: true }, async (session) => {
      const read = (collection: Collection, projection?: Document) =>
        collection.find({}, { projection, session }).sort({ _id: 1 }).toArray()

      for (const { name } of list.sort((a, b) => a.name.localeCompare(b.name))) {
        const collection = db.collection(name)
        switch (name) {
          case 'users': {
            const authors = await read(collection, { name: 1, createdAt: 1, updatedAt: 1 })
            // Keep author relationships and public display names. Credentials never leave the VPS.
            collections[name] = authors.map((author) => ({
              ...author,
              email: `author-${author._id.toString()}@example.invalid`,
            }))
            counts[name] = authors.length
            break
          }
          case 'forms': {
            const docs = await read(collection)
            collections[name] = docs.map((doc) => ({
              ...doc,
              emails: doc.emails?.map((email: Document) => ({
                ...email,
                emailTo: 'recipient@example.invalid',
                emailFrom: 'sender@example.invalid',
                replyTo: undefined,
                cc: undefined,
                bcc: undefined,
              })),
            }))
            counts[name] = docs.length
            break
          }
          case 'form-submissions': {
            const docs = await read(collection)
            collections[name] = docs.map((doc) => ({
              ...doc,
              submissionData: doc.submissionData?.map((field: Document) => ({
                ...field,
                value: 'REDACTED',
              })),
            }))
            counts[name] = docs.length
            break
          }
          case 'payload-preferences': {
            const docs = await read(collection)
            collections[name] = docs.map((doc) => ({ ...doc, value: { rehearsal: true } }))
            counts[name] = docs.length
            break
          }
          default: {
            const exported = rehearsalCollections.has(name)
            // Track private records and runtime state by totals for this preview rehearsal.
            const docs = await read(collection, exported ? undefined : { _id: 1 })
            if (exported) collections[name] = docs
            counts[name] = docs.length
          }
        }
      }
    })

    process.stdout.write(JSON.stringify({ format: 1, collectedAt, counts, collections }))
  } finally {
    await client.close()
  }
}

main().catch((error: unknown) => {
  const name = error instanceof Error ? error.name : 'Unknown error'
  const code = (error as { code?: number })?.code
  console.error(`MongoDB rehearsal export failed (${name}${code ? `, ${code}` : ''})`)
  process.exitCode = 1
})


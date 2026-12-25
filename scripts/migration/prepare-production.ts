import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { BSON } from 'mongodb'

const [source, target] = process.argv.slice(2)
assert.ok(source && target, 'Pass the private MongoDB backup and output path')
const snapshot = BSON.EJSON.parse(readFileSync(source, 'utf8')) as {
  database: string
  capturedAt: Date
  collections: Record<string, Record<string, unknown>[]>
}
assert.equal(snapshot.database, 'witelectrical')
const collections = snapshot.collections
assert.equal(collections['payload-locked-documents']?.length ?? 0, 0, 'Active document locks need review')
assert.equal(collections['payload-jobs']?.length ?? 0, 0, 'Pending or historical jobs need migration review')
for (const user of collections.users ?? []) {
  delete user.sessions
  delete user.resetPasswordToken
  delete user.resetPasswordExpiration
}
writeFileSync(target, JSON.stringify({
  format: 1,
  collectedAt: snapshot.capturedAt.toISOString(),
  counts: Object.fromEntries(Object.entries(collections).map(([name, docs]) => [name, docs.length])),
  collections,
}), { flag: 'wx', mode: 0o600 })

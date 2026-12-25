import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'

const [databaseFile, sqlFile] = process.argv.slice(2)
assert.ok(
  databaseFile && sqlFile,
  'Pass the validated local D1 SQLite file and a new private SQL output path',
)

function identifier(value: string) {
  return `"${value.replaceAll('"', '""')}"`
}

const database = new DatabaseSync(databaseFile, { readOnly: true })
try {
  const invalid = database.prepare('PRAGMA foreign_key_check').all()
  assert.equal(invalid.length, 0, 'Local D1 contains broken relationships')
  const dataTables = database
    .prepare("SELECT name FROM sqlite_schema WHERE type = 'table' ORDER BY name")
    .all()
    .map(({ name }) => String(name))
    .filter(
      (name) => !name.startsWith('sqlite_') && !name.startsWith('_cf_') && !name.startsWith('_mf_'),
    )
    .filter((name) => database.prepare(`SELECT 1 FROM ${identifier(name)} LIMIT 1`).get())

  const pending = new Map(
    dataTables.map((table) => {
      const refs = database.prepare(`PRAGMA foreign_key_list(${identifier(table)})`).all()
      const parents = new Set(
        refs.map((ref) => String(ref.table)).filter((parent) => parent !== table && dataTables.includes(parent)),
      )
      return [table, parents]
    }),
  )
  const statements: string[] = []

  while (pending.size) {
    const next = [...pending].find(
      ([, parents]) => ![...parents].some((parent) => pending.has(parent)),
    )
    assert.ok(next, 'Foreign-key cycle in the data-bearing tables')
    const [table] = next
    const columns = database
      .prepare(`PRAGMA table_info(${identifier(table)})`)
      .all()
      .map(({ name }) => identifier(String(name)))
    const selection = columns.map((column, index) => `quote(${column}) AS q${index}`).join(', ')
    const self = database.prepare(`PRAGMA foreign_key_list(${identifier(table)})`).all()
      .filter((ref) => ref.table === table)
    assert.ok(self.length <= 1, `Multiple self-reference columns in ${table}`)
    const [reference] = self
    let rows
    if (reference) {
      const key = identifier(String(reference.to))
      const parentKey = identifier(String(reference.from))
      const sourceTable = identifier(table)
      rows = database.prepare(`
        WITH RECURSIVE tree(key, depth) AS (
          SELECT ${key}, 0 FROM ${sourceTable} WHERE ${parentKey} IS NULL
          UNION ALL
          SELECT child.${key}, tree.depth + 1 FROM ${sourceTable} AS child
          JOIN tree ON child.${parentKey} = tree.key
        )
        SELECT ${selection} FROM ${sourceTable} JOIN tree
        ON ${sourceTable}.${key} = tree.key ORDER BY tree.depth
      `).all()
      const total = database.prepare(`SELECT count(*) AS total FROM ${sourceTable}`).get()?.total
      assert.equal(rows.length, total, `Unordered self-references in ${table}`)
    } else {
      rows = database.prepare(`SELECT ${selection} FROM ${identifier(table)}`).all()
    }
    for (const row of rows) {
      const statement = `INSERT INTO ${identifier(table)} (${columns.join(', ')}) VALUES (${Object.values(row).join(', ')});`
      assert.ok(
        Buffer.byteLength(statement) < 100_000,
        `A row in ${table} exceeds the D1 statement limit`,
      )
      statements.push(statement)
    }
    pending.delete(table)
  }

  writeFileSync(sqlFile, `${statements.join('\n')}\n`, { flag: 'wx', mode: 0o600 })
  console.log(
    `Ordered ${statements.length} rows across ${dataTables.length} tables by foreign-key dependency`,
  )
} finally {
  database.close()
}


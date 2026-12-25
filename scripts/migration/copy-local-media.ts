import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { writeFile } from 'node:fs/promises'
import { getPlatformProxy } from 'wrangler'
import type { Media } from '../../src/payload-types'

const source = 'https://witelectrical.com'
const prefix = 'wit-electrical-media'
const digest = (bytes: ArrayBuffer) => createHash('sha256').update(new Uint8Array(bytes)).digest('hex')

async function main() {
  assert.ok(!process.env.CLOUDFLARE_ENV, 'Use the unqualified local bindings')
  const reportPath = process.argv[2]
  assert.ok(reportPath, 'Specify the local media report path')
  const listing = await fetch(source + '/api/media?depth=0&limit=100')
  assert.ok(listing.ok, 'Read source media inventory')
  const { docs, hasNextPage } = (await listing.json()) as { docs: Media[]; hasNextPage: boolean }
  assert.equal(hasNextPage, false, 'Implement pagination if the source inventory grows')
  const files = docs.flatMap((doc) => [doc, ...Object.values(doc.sizes ?? {})])
    .filter((item) => item?.filename && item?.url)
  const proxy = await getPlatformProxy<CloudflareEnv>({ remoteBindings: false })
  try {
    const results = []
    for (let index = 0; index < files.length; index += 6) {
      const batch = await Promise.all(files.slice(index, index + 6).map(async (file) => {
        const url = new URL(file.url!, source)
        const filename = file.filename!
        assert.equal(url.origin, source)
        assert.equal(url.pathname.startsWith('/api/media/file/'), true)
        assert.ok(!filename.includes('/') && !filename.includes('\\'))
        const key = prefix + '/' + filename
        const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(30_000) })
        if (response.status === 403 || response.status === 404) {
          await response.body?.cancel()
          return { key, status: response.status }
        }
        assert.ok(response.ok, 'Read the live media object ' + key)
        const bytes = await response.arrayBuffer()
        assert.equal(bytes.byteLength, file.filesize, 'Verify CMS media size for ' + key)
        const contentType = response.headers.get('Content-Type') ?? undefined
        assert.equal(contentType?.split(';')[0], file.mimeType)
        const sha256 = digest(bytes)
        await proxy.env.R2.put(key, bytes, { httpMetadata: { contentType } })
        const stored = await proxy.env.R2.get(key)
        assert.ok(stored)
        assert.equal(stored.httpMetadata?.contentType, contentType)
        assert.equal(stored.size, file.filesize)
        assert.equal(digest(await stored.arrayBuffer()), sha256)
        return { key, status: 200, size: stored.size, contentType, sha256 }
      }))
      results.push(...batch)
    }
    await writeFile(reportPath, JSON.stringify({ collectedAt: new Date().toISOString(), results }, null, 2))
    const matched = results.filter((item) => item.status === 200).length
    console.log('Media verified byte for byte in local R2:', matched)
    console.log('URLs already unavailable on the VPS:', results.length - matched)
  } finally {
    await proxy.dispose()
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Local media copy failed')
  process.exitCode = 1
})

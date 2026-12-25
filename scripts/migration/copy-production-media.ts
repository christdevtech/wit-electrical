import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
const accessDomain = 'round-hat-59bc.cloudflareaccess.com'
const origin = 'https://wit-electrical-cloudflare.wit-link-worker.workers.dev'

const source =
  'https://api.cloudflare.com/client/v4/accounts/da1236b83cfcd90ab58933829ab4def5/r2/buckets/payload-cms/objects'
const bucket = 'wit-electrical-production'
const target = `https://api.cloudflare.com/client/v4/accounts/1109864c67844975308f062137838975/r2/buckets/${bucket}/objects`
const prefix = 'wit-electrical-media/'
const sourceNamespace = 'payload-cms/'
const httpHeaders: Record<string, string> = {
  contentType: 'Content-Type',
  contentDisposition: 'Content-Disposition',
  contentLanguage: 'Content-Language',
  contentEncoding: 'Content-Encoding',
  cacheControl: 'Cache-Control',
  cacheExpiry: 'Expires',
}

type Media = { prefix?: string; filename?: string; sizes?: Record<string, { filename?: string }> }
type ObjectMetadata = {
  key: string
  size: number
  http_metadata?: Record<string, string>
  custom_metadata?: Record<string, string>
}

function objectURL(base: string, key: string) {
  return `${base}/${key.split('/').map(encodeURIComponent).join('/')}`
}

function checksum(bytes: Uint8Array) {
  return createHash('sha256').update(bytes).digest('hex')
}

async function main() {
  const [snapshotPath, reportPath, mode] = process.argv.slice(2)
  assert.ok(
    snapshotPath && reportPath && (mode === '--plan' || mode === '--copy'),
    'Pass a private snapshot path, report path and --plan or --copy',
  )
  const snapshot = JSON.parse(await readFile(snapshotPath, 'utf8')) as {
    format: number
    collections: { media: Media[] }
  }
  assert.equal(snapshot.format, 1)
  const keys = new Set<string>()
  for (const media of snapshot.collections.media) {
    assert.ok(!media.prefix || media.prefix + '/' === prefix, 'Unexpected media prefix in snapshot')
    for (const filename of [
      media.filename,
      ...Object.values(media.sizes ?? {}).map((size) => size?.filename),
    ]) {
      if (!filename) continue
      assert.ok(
        !/[\\/]/.test(filename) && filename !== '.' && filename !== '..',
        'Unexpected media filename',
      )
      keys.add(`${prefix}${filename}`)
    }
  }

  const require = createRequire(import.meta.url)
  const cli = join(dirname(require.resolve('wrangler/package.json')), 'bin', 'wrangler.js')
  const { token } = JSON.parse(
    execFileSync(process.execPath, [cli, 'auth', 'token', '--json'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }),
  ) as { token: string }
  assert.ok(token, 'Wrangler authentication is required')

  async function apiRequest(url: string, options?: RequestInit): Promise<Response> {
    const headers = new Headers(options?.headers)
    headers.set('Authorization', `Bearer ${token}`)
    for (let attempt = 0; ; attempt++) {
      let retryAfter = 0
      try {
        const response = await fetch(url, {
          ...options,
          headers,
          signal: AbortSignal.timeout(45_000),
        })
        if ((response.status !== 429 && response.status < 500) || attempt === 4) return response
        retryAfter = Number(response.headers.get('retry-after')) || 0
        await response.body?.cancel()
      } catch (error) {
        if (attempt === 4 || !(error instanceof Error)) throw error
      }
      await delay(Math.max(retryAfter * 1000, 1000 * 2 ** attempt))
    }
  }

  const inventory = new Map<string, ObjectMetadata>()
  let cursor = ''
  do {
    const query = new URLSearchParams({ prefix: `${sourceNamespace}${prefix}`, per_page: '1000' })
    if (cursor) query.set('cursor', cursor)
    const list = await apiRequest(`${source}?${query}`)
    assert.ok(list.ok, `Source R2 listing returned ${list.status}`)
    const page = (await list.json()) as {
      result: ObjectMetadata[]
      result_info?: { is_truncated?: boolean; cursor?: string }
    }
    for (const object of page.result) inventory.set(object.key, object)
    cursor = page.result_info?.is_truncated ? page.result_info.cursor || '' : ''
  } while (cursor)

  const missing: string[] = []
  const plan = [...keys].sort().flatMap((key) => {
    const object = inventory.get(`${sourceNamespace}${key}`)
    if (!object) {
      missing.push(key)
      return []
    }
    assert.equal(
      Object.keys(object.custom_metadata ?? {}).length,
      0,
      'Custom object metadata requires an S3-compatible copy',
    )
    return [{ key, object }]
  })
  console.log(
    `Source R2 matched ${plan.length} CMS keys, ${plan.reduce((total, item) => total + item.object.size, 0)} bytes`,
  )
  console.log('Missing approved source keys:', missing.length)
  assert.ok(missing.length <= 50, 'More media is missing than approved')
  if (mode === '--plan') {
    await writeFile(reportPath, JSON.stringify({ plan, missing }, null, 2), { mode: 0o600 })
    return
  }

  const privatePaths = ['/', '/admin', '/api/media', '/next/preview']
  for (const path of privatePaths) {
    const response = await fetch(origin + path + '?gateProbe=' + Date.now(), {
      redirect: 'manual',
      signal: AbortSignal.timeout(15_000),
    })
    const location = response.headers.get('location')
    assert.ok(
      response.status === 302 && location && new URL(location).hostname === accessDomain,
      `Anonymous preview ${path} did not require Access sign-in`,
    )
    await response.body?.cancel()
  }

  const report: {
    sourceKey: string
    key: string
    size: number
    sha256: string
    contentType: string
  }[] = []
  const requests = plan.values()
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      for (const { key, object } of requests) {
        const input = await apiRequest(objectURL(source, object.key))
        assert.ok(input.ok, `Source R2 read failed for ${key} (${input.status})`)
        const bytes = new Uint8Array(await input.arrayBuffer())
        const sha256 = checksum(bytes)
        assert.equal(bytes.byteLength, object.size, `Source byte count changed for ${key}`)
        const metadata = object.http_metadata ?? {}
        const contentType =
          metadata.contentType ?? input.headers.get('content-type') ?? 'application/octet-stream'
        const headers = new Headers({ 'Content-Type': contentType })
        for (const [name, value] of Object.entries(metadata)) {
          const httpName = httpHeaders[name]
          assert.ok(httpName, `Unexpected R2 HTTP metadata field: ${name}`)
          headers.set(httpName, value)
        }

        const url = objectURL(target, key)
        let output = await apiRequest(url)
        if (output.status === 404) {
          await output.body?.cancel()
          const upload = await apiRequest(url, { method: 'PUT', headers, body: bytes })
          assert.ok(upload.ok, `Target R2 upload failed for ${key} (${upload.status})`)
          await upload.body?.cancel()
          output = await apiRequest(url)
        }
        assert.ok(output.ok, `Target R2 read failed for ${key} (${output.status})`)
        assert.equal(
          output.headers.get('content-type'),
          contentType,
          `Content-Type changed for ${key}`,
        )
        assert.equal(
          checksum(new Uint8Array(await output.arrayBuffer())),
          sha256,
          `Target bytes differ for ${key}`,
        )
        report.push({ sourceKey: object.key, key, size: bytes.length, sha256, contentType })
      }
    }),
  )
  report.sort((a, b) => a.key.localeCompare(b.key))
  await writeFile(reportPath, JSON.stringify({ verified: report, missing }, null, 2), { mode: 0o600 })
  console.log(`Verified ${report.length} objects by SHA-256 and Content-Type in ${bucket}`)
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'R2 rehearsal operation failed')
  process.exitCode = 1
})



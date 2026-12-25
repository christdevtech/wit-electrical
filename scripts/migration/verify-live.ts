import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

const origin = 'https://witelectrical.com'
const [mediaReport, mode] = process.argv.slice(2)
assert.ok(mediaReport, 'Pass the verified production R2 copy report')
const report = JSON.parse(readFileSync(mediaReport, 'utf8')) as {
  verified: { key: string; sha256: string; contentType: string }[]
  missing: string[]
}

async function get(path: string) {
  return fetch(origin + path, {
    redirect: 'manual',
    cache: 'no-store',
    signal: AbortSignal.timeout(20_000),
  })
}

async function main() {
  let pages: { slug: string }[] = []
  let services: { slug: string }[] = []
  for (const [slug, count] of [['pages', 4], ['services', 9]] as const) {
    const response = await get('/api/' + slug + '?depth=0&limit=100')
    assert.equal(response.headers.get('x-wit-platform'), 'cloudflare')
    assert.equal(response.status, 200)
    const { docs } = (await response.json()) as { docs: { slug: string }[] }
    assert.equal(docs.length, count, slug + ' publication count')
    if (slug === 'pages') pages = docs
    else services = docs
  }
  const paths = new Set([
    '/', '/admin/login', '/services', '/posts', '/search?q=electrical',
    '/robots.txt', '/sitemap.xml', '/pages-sitemap.xml', '/posts-sitemap.xml',
    ...pages.map(({ slug }) => slug === 'home' ? '/' : '/' + slug),
    ...services.map(({ slug }) => '/services/' + slug),
  ])
  const renderedMedia = new Set<string>()
  for (const path of paths) {
    const response = await get(path)
    assert.equal(response.status, 200, path)
    if (path === '/' || path === '/about-us' || path === '/services') {
      const html = await response.text()
      let images = 0
      for (const [, src] of html.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/g)) {
        const url = new URL(src.replaceAll('&amp;', '&'), origin)
        if (!url.pathname.startsWith('/api/media/file/')) continue
        assert.equal(url.origin, origin, 'Rendered media origin')
        assert.equal(url.searchParams.get('prefix'), 'wit-electrical-media', 'Rendered media prefix')
        renderedMedia.add(url.pathname + url.search)
        images++
      }
      assert.ok(images > 0, path + ' renders direct media URLs')
    } else {
      await response.body?.cancel()
    }
  }
  for (const path of ['/api/users', '/api/form-submissions', '/next/preview']) {
    const response = await get(path)
    assert.equal(response.status, 403, path)
    await response.body?.cancel()
  }
  const alias = await fetch('https://www.witelectrical.com/services?migration=check', {
    redirect: 'manual',
    signal: AbortSignal.timeout(20_000),
  })
  assert.equal(alias.status, 301)
  assert.equal(alias.headers.get('location'), origin + '/services?migration=check')
  await alias.body?.cancel()

  const availableKeys = new Set(report.verified.map(({ key }) => key))
  for (const path of renderedMedia) {
    const url = new URL(path, origin)
    const key = 'wit-electrical-media/' + decodeURIComponent(url.pathname.split('/').at(-1)!)
    if (!availableKeys.has(key)) continue
    const response = await get(path)
    assert.equal(response.status, 200, path)
    await response.body?.cancel()
  }

  const filenames = report.verified.map((object) => ({
    ...object,
    url: '/api/media/file/' + encodeURIComponent(object.key.split('/').at(-1)!) + '?prefix=wit-electrical-media',
  }))
  const files = mode === '--all-media' ? filenames : filenames.slice(0, 4)
  for (let offset = 0; offset < files.length; offset += 6) {
    await Promise.all(files.slice(offset, offset + 6).map(async (item) => {
      const response = await get(item.url)
      assert.equal(response.status, 200, item.key)
      assert.equal(response.headers.get('content-type'), item.contentType)
      const digest = createHash('sha256').update(Buffer.from(await response.arrayBuffer())).digest('hex')
      assert.equal(digest, item.sha256, item.key + ' checksum')
    }))
  }
  const missing = report.missing[0]
  if (missing) {
    const response = await get('/api/media/file/' + encodeURIComponent(missing.split('/').at(-1)!) + '?prefix=wit-electrical-media')
    assert.ok(response.status === 403 || response.status === 404, 'Known unavailable URL')
    await response.body?.cancel()
  }
  console.log('Verified', paths.size, 'public and CMS routes, authorization, the www redirect and', files.length, 'R2 media objects.')
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Production HTTP smoke test failed')
  process.exitCode = 1
})

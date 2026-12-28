const documentRoutes = [
  [/^\/$/, 'pages', true],
  [/^\/posts(?:\/page\/\d+)?$/, 'posts', true],
  [/^\/posts\/[a-z0-9][a-z0-9-]*$/, 'posts', false],
  [/^\/services(?:\/page\/\d+)?$/, 'services', true],
  [/^\/services\/[a-z0-9][a-z0-9-]*$/, 'services', false],
] as const
const reservedRoutes = new Set(['admin', 'api', 'next', 'search', 'subscribe', 'unsubscribe', 'verify', 'login', 'logout', 'account', 'preview', 'draft', 'register', 'registration', 'posts', 'services'])
const plainSlug = /^[a-z0-9][a-z0-9-]*$/
const privateHeaders = [
  'authorization', 'cf-access-jwt-assertion', 'range', 'if-match', 'if-none-match',
  'if-modified-since', 'if-unmodified-since', 'if-range', 'rsc', 'next-action',
  'next-router-state-tree', 'next-router-prefetch', 'next-router-segment-prefetch',
  'next-url', 'x-nextjs-data', 'x-middleware-prefetch', 'purpose', 'sec-purpose',
  '_rsc',
]

export const allPublishedHtml = 'published-html'
export const publishedListings = 'published-listings'
export const collectionTag = (collection: string) => 'published-' + collection

function documentTags(pathname: string): string[] | undefined {
  for (const [pattern, collection, listing] of documentRoutes) {
    if (pattern.test(pathname)) {
      return [allPublishedHtml, collectionTag(collection), ...(listing ? [publishedListings] : [])]
    }
  }
  const slug = pathname.slice(1)
  if (plainSlug.test(slug) && !reservedRoutes.has(slug)) {
    // Generic CMS pages can embed lists from any public collection.
    return [allPublishedHtml, collectionTag('pages'), publishedListings]
  }

}

export function publicDocument(request: Request, origin: string | undefined): Request | undefined {
  const url = new URL(request.url)
  const headers = request.headers
  if (request.method !== 'GET' || url.origin !== origin || !documentTags(url.pathname)) return
  const accept = headers.get('accept')
  const destination = headers.get('sec-fetch-dest')
  if ((accept && !accept.includes('text/html') && accept.trim() !== '*/*') ||
      (destination && destination !== 'document') ||
      privateHeaders.some(header => headers.has(header))) return
  const cookies = (headers.get('cookie') ?? '').split(';').map(cookie => cookie.trim().split('=')[0])
  if (cookies.some(cookie => cookie && !/^_ga(?:_[a-z0-9]+)?$/i.test(cookie))) return
  for (const key of url.searchParams.keys()) {
    if (!/^utm_(?:source|medium|campaign|term|content|id)$/i.test(key)) return
  }
  url.search = ''
  return new Request(url, { headers: { Accept: 'text/html' } })
}

export function publishedResponse(request: Request, upstream: Response): Response {
  const tags = documentTags(new URL(request.url).pathname)
  const headers = new Headers(upstream.headers)
  const cacheable = tags && upstream.status === 200 && upstream.body &&
    headers.get('content-type')?.startsWith('text/html') &&
    !headers.has('set-cookie') && !headers.has('x-middleware-set-cookie') &&
    !headers.get('vary')?.split(',').some(value => value.trim() === '*')

  headers.delete('CDN-Cache-Control')
  headers.delete('Cloudflare-CDN-Cache-Control')
  headers.delete('Cache-Tag')
  headers.set('Cache-Control', cacheable ? 'public, max-age=900' : 'private, no-store')
  if (cacheable) {
    headers.set('Cache-Tag', tags.join(','))
    headers.set('X-Public-HTML-Render', crypto.randomUUID())
  }
  return new Response(upstream.body, { status: upstream.status, statusText: upstream.statusText, headers })
}

export function browserResponse(upstream: Response): Response {
  const response = new Response(upstream.body, upstream)
  const status = response.headers.get('cf-cache-status')
  response.headers.delete('Cache-Tag')
  response.headers.set('Cache-Control', 'private, no-store')
  if (status) response.headers.set('X-Public-HTML-Cache', status)
  return response
}

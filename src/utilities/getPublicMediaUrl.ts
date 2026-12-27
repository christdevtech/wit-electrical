import type { Media } from '@/payload-types'

const site = 'https://witelectrical.com'
const publicHost = 'https://media.witelectrical.com'
const publicPrefix = 'wit-electrical-media'
const acceptedPrefixes = new Set([publicPrefix])
const sizeNames = ['thumbnail', 'small', 'medium', 'large', 'xlarge'] as const
// These source objects were already unavailable at the Cloudflare migration cutover.
const unavailable = new Set([
  '2151589648-1200x630.jpg',
  '2151589648-1400x784.jpg',
  '2151589648-1920x1075.jpg',
  '2151589648-300x168.jpg',
  '2151589648-500x500.jpg',
  '2151589648-600x336.jpg',
  '2151589648-900x504.jpg',
  '2151589648.jpg',
  'image-hero1-1200x630.webp',
  'image-hero1-1400x788.webp',
  'image-hero1-1920x1080.webp',
  'image-hero1-300x169.webp',
  'image-hero1-500x500.webp',
  'image-hero1-600x338.webp',
  'image-hero1-900x506.webp',
  'image-hero1.webp',
  'image-post1-1200x630.webp',
  'image-post1-1400x788.webp',
  'image-post1-1920x1080.webp',
  'image-post1-300x169.webp',
  'image-post1-500x500.webp',
  'image-post1-600x338.webp',
  'image-post1-900x506.webp',
  'image-post1.webp',
  'image-post2-1200x630.webp',
  'image-post2-1400x788.webp',
  'image-post2-1920x1080.webp',
  'image-post2-300x169.webp',
  'image-post2-500x500.webp',
  'image-post2-600x338.webp',
  'image-post2-900x506.webp',
  'image-post2.webp',
  'image-post3-1200x630.webp',
  'image-post3-1400x788.webp',
  'image-post3-1920x1080.webp',
  'image-post3-300x169.webp',
  'image-post3-500x500.webp',
  'image-post3-600x338.webp',
  'image-post3-900x506.webp',
  'image-post3.webp',
  'lightbulb-1875247_1280-1200x630.jpg',
  'lightbulb-1875247_1280-300x180.jpg',
  'lightbulb-1875247_1280-500x500.jpg',
  'lightbulb-1875247_1280-600x360.jpg',
  'lightbulb-1875247_1280-900x540.jpg',
  'lightbulb-1875247_1280.jpg',
  'logo-300x113.png',
  'logo-light-300x113.png',
  'logo-light.png',
  'logo.png',
])

type MediaFile = {
  filename?: string | null
  url?: string | null
  width?: number | null
  height?: number | null
  filesize?: number | null
}

export function getPublicMediaUrl(value?: string | null, version?: string | null): string | undefined {
  if (!value) return

  try {
    const source = new URL(value, site)
    let filename: string | undefined
    if (source.origin === publicHost && source.pathname.startsWith('/' + publicPrefix + '/')) {
      filename = source.pathname.slice(publicPrefix.length + 2)
    } else if (source.origin === site || source.origin === 'https://www.witelectrical.com') {
      const prefix = source.searchParams.get('prefix')
      if (prefix && !acceptedPrefixes.has(prefix)) return
      filename = /^\/api\/media\/file\/([^/]+)$/.exec(source.pathname)?.[1]
    }
    if (!filename || source.username || source.password || source.hash) return
    if ([...source.searchParams.keys()].some((key) => !['prefix', 'v', 't'].includes(key))) return

    const key = decodeURIComponent(filename)
    if (/[/\\]/.test(key) || !/\.(?:avif|gif|jpe?g|png|svg|webp)$/i.test(key) || unavailable.has(key)) return

    const target = new URL('/' + publicPrefix + '/' + encodeURIComponent(key), publicHost)
    const cacheTag = version || source.searchParams.get('v') || source.searchParams.get('t')
    if (cacheTag) target.searchParams.set('v', cacheTag)
    return target.href
  } catch {
    return undefined
  }
}

export function getPublicResponsiveImage(media: Media) {
  const original = getPublicMediaUrl(media.url, media.updatedAt)
  const candidates = new Map<number, string>()

  function add(file: MediaFile, url: string | undefined) {
    if (!url || !file.width || !Number.isInteger(file.width) || file.width < 1) return
    if (!candidates.has(file.width)) candidates.set(file.width, url)
  }

  add(media, original)
  for (const name of sizeNames) {
    const variant = media.sizes?.[name]
    if (!variant?.width || !variant.height || !variant.url) continue
    if (media.width && media.height) {
      const aspectDelta = Math.abs((variant.width / variant.height) / (media.width / media.height) - 1)
      if (variant.width > media.width || aspectDelta > 0.03) continue
    }
    if (original && media.filesize && variant.filesize && variant.filesize >= media.filesize) continue
    add(variant, getPublicMediaUrl(variant.url, media.updatedAt))
  }

  const widths = [...candidates].sort(([a], [b]) => a - b)
  const src = original ?? widths.at(-1)?.[1]
  if (!src) return

  return {
    src,
    srcSet: widths.length > 1 ? widths.map(([width, url]) => url + ' ' + width + 'w').join(', ') : undefined,
  }
}

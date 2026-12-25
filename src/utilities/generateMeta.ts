import type { Metadata } from 'next'
import type { Page, Post, Service } from '../payload-types'
import { defaultShareImage, mergeOpenGraph } from './mergeOpenGraph'
import { getMediaUrl } from './getMediaUrl'
import { getServerSideURL } from './getURL'

type Document = Partial<Page> | Partial<Post> | Partial<Service>

function getShareImage(doc: Document | null) {
  const media = doc?.meta?.image
  if (!media || typeof media !== 'object' || !media.mimeType?.startsWith('image/')) {
    return defaultShareImage
  }

  const rendition = media.sizes?.og?.url ? media.sizes.og : media
  if (!rendition.url) return defaultShareImage

  return {
    url: new URL(getMediaUrl(rendition.url, media.updatedAt), getServerSideURL()).href,
    width: rendition.width ?? undefined,
    height: rendition.height ?? undefined,
    type: rendition.mimeType ?? media.mimeType,
    alt: media.alt || doc?.title || 'WIT Electrical',
  }
}

export function generateMeta({ doc, path }: { doc: Document | null; path: string }): Metadata {
  const title = doc?.meta?.title ? doc.meta.title + ' | WIT Electrical' : 'WIT Electrical'
  const description = doc?.meta?.description || undefined
  const image = getShareImage(doc)

  return {
    title,
    description,
    openGraph: mergeOpenGraph({
      title,
      description,
      images: [image],
      url: new URL(path, getServerSideURL()).href,
    }),
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  }
}

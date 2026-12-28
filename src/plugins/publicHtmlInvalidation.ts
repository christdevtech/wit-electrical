import { AsyncLocalStorage } from 'node:async_hooks'
import type { Plugin } from 'payload'
import { allPublishedHtml, collectionTag, publishedListings } from '../../publicHtmlCache'

// The Payload server and the Worker wrapper are built into separate modules.
const isolate = globalThis as typeof globalThis & {
  publishedHtmlChanges?: AsyncLocalStorage<Set<string>>
}
const changes = isolate.publishedHtmlChanges ??= new AsyncLocalStorage<Set<string>>()

type PublishedHtmlBinding = {
  fetch(request: Request): Promise<Response>
  purge(tags: string[]): Promise<void>
}

export function publishedHtmlBinding(ctx: ExecutionContext): PublishedHtmlBinding {
  return (ctx.exports as unknown as { PublishedHtml: PublishedHtmlBinding }).PublishedHtml
}

export async function flushPublishedChanges<T>(
  ctx: ExecutionContext,
  operation: () => Promise<T>,
): Promise<T> {
  const tags = new Set<string>()
  try {
    return await changes.run(tags, operation)
  } finally {
    // Payload mutations and scheduled jobs finish their database writes before purging.
    if (tags.size && ctx.exports) {
      const invalidate = () => publishedHtmlBinding(ctx).purge([...tags])
      try {
        await invalidate()
      } catch {
        try {
          await invalidate()
        } catch {
          console.error('Published HTML purge failed after retry. Edge entries expire within 15 minutes.')
        }
      }
    }
  }
}

const publicCollections = new Set(['pages', 'posts', 'categories', 'media', 'forms', 'redirects', 'services', 'staff', 'partnerships', 'partners'])
const sharedCollections = new Set(["media","forms","redirects"])

export const publicHtmlInvalidation: Plugin = config => ({
  ...config,
  collections: config.collections?.map(collection => {
    if (!publicCollections.has(collection.slug)) return collection
    const invalidate = () => {
      const tags = changes.getStore()
      if (sharedCollections.has(collection.slug)) {
        tags?.add(allPublishedHtml)
      } else {
        tags?.add(publishedListings)
        tags?.add(collectionTag(collection.slug))
        if (collection.slug === 'categories') tags?.add(collectionTag('posts'))
      }
    }
    return {
      ...collection,
      hooks: {
        ...collection.hooks,
        afterChange: [
          ...(collection.hooks?.afterChange ?? []),
          ({ doc, previousDoc }) => {
            if (typeof collection.versions !== 'object' || !collection.versions.drafts ||
                doc._status === 'published' || previousDoc?._status === 'published') invalidate()
            return doc
          },
        ],
        afterDelete: [
          ...(collection.hooks?.afterDelete ?? []),
          ({ doc }) => { invalidate(); return doc },
        ],
      },
    }
  }),
  globals: config.globals?.map(global => ({
    ...global,
    hooks: {
      ...global.hooks,
      afterChange: [
        ...(global.hooks?.afterChange ?? []),
        ({ doc }) => { changes.getStore()?.add(allPublishedHtml); return doc },
      ],
    },
  })),
})

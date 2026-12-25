import type { Metadata } from 'next/types'


import configPromise from '@payload-config'
import { getPayload } from 'payload'
import React from 'react'
import { Search } from '@/search/Component'
import PageClient from './page.client'
import { Card } from '@/components/Card'

export const dynamic = 'force-dynamic'

type Args = {
  searchParams: Promise<{
    q: string
  }>
}
export default async function Page({ searchParams: searchParamsPromise }: Args) {
  const { q: query } = await searchParamsPromise
  const payload = await getPayload({ config: configPromise })

  const results = await payload.find({
    collection: 'search',
    depth: 0,
    limit: 12,
    overrideAccess: false,
    select: {
      doc: true,
    },
    pagination: false,
    ...(query
      ? {
          where: {
            or: [
              {
                title: {
                  like: query,
                },
              },
              {
                'meta.description': {
                  like: query,
                },
              },
              {
                'meta.title': {
                  like: query,
                },
              },
              {
                slug: {
                  like: query,
                },
              },
            ],
          },
        }
      : {}),
  })

  const references = results.docs.flatMap(({ doc }) => {
    if (!doc || !['posts', 'services'].includes(doc.relationTo)) return []
    const id = typeof doc.value === 'object' ? doc.value.id : doc.value
    return id ? [{ collection: doc.relationTo, id }] : []
  })
  const postIds = references.filter(({ collection }) => collection === 'posts').map(({ id }) => id)
  const serviceIds = references.filter(({ collection }) => collection === 'services').map(({ id }) => id)
  const select = {
    title: true,
    slug: true,
    categories: true,
    meta: true,
    heroImage: true,
    publishedAt: true,
  } as const

  const [posts, services] = await Promise.all([
    postIds.length ? payload.find({
      collection: 'posts', where: { id: { in: postIds } }, depth: 1, pagination: false,
      overrideAccess: false, select,
    }) : undefined,
    serviceIds.length ? payload.find({
      collection: 'services', where: { id: { in: serviceIds } }, depth: 1, pagination: false,
      overrideAccess: false, select,
    }) : undefined,
  ])
  const postsById = new Map(posts?.docs.map((doc) => [doc.id, doc]))
  const servicesById = new Map(services?.docs.map((doc) => [doc.id, doc]))
  const cards = references.flatMap(({ collection, id }) => {
    const doc = (collection === 'posts' ? postsById : servicesById).get(id)
    return doc ? [<Card key={collection + ':' + id} doc={doc} relationTo={collection} showCategories />] : []
  })

  return (
    <div className="pt-24 pb-24">
      <PageClient />
      <div className="container mb-16">
        <div className="prose dark:prose-invert max-w-none text-center">
          <h1 className="mb-8 lg:mb-16">Search</h1>

          <div className="max-w-[50rem] mx-auto">
            <Search />
          </div>
        </div>
      </div>

      {cards.length ? (
        <div className="container site-collection-archive">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
            {cards}
          </div>
        </div>
      ) : (
        <div className="container">No results found.</div>
      )}
    </div>
  )
}

export function generateMetadata(): Metadata {
  return {
    title: `WIT Electrical Search`,
  }
}

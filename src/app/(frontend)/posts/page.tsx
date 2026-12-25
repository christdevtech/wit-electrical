import type { Metadata } from 'next/types'

import { CollectionArchive } from '@/components/CollectionArchive'
import { PageRange } from '@/components/PageRange'
import { Pagination } from '@/components/Pagination'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import React from 'react'
import PageClient from './page.client'

export const dynamic = 'force-dynamic'

import { ArchiveHero } from '@/heros/ArchiveHero'

export default async function Page() {
  const payload = await getPayload({ config: configPromise })

  const posts = await payload.find({
    collection: 'posts',
    depth: 1,
    limit: 12,
    overrideAccess: false,
    select: {
      title: true,
      slug: true,
      categories: true,
      meta: true,
      heroImage: true,
      publishedAt: true,
    },
  })

  return (
    <div className="pb-24">
      <PageClient />
      <ArchiveHero type="posts" />

      {posts.totalDocs > 1 && (
        <PageRange
          className="container site-collection-archive site-post-archive mb-5"
          collection="posts"
          currentPage={posts.page}
          limit={12}
          totalDocs={posts.totalDocs}
        />
      )}

      {posts.totalDocs === 0 ? (
        <p className="container site-collection-archive site-post-archive">Articles will appear here when they are published.</p>
      ) : (
        <CollectionArchive
          className={posts.totalDocs === 1 ? 'site-post-archive' : undefined}
          docs={posts.docs}
          relationTo="posts"
          featureSinglePost
        />
      )}

      <div className="container">
        {posts.totalPages > 1 && posts.page && (
          <Pagination page={posts.page} totalPages={posts.totalPages} />
        )}
      </div>
    </div>
  )
}

export function generateMetadata(): Metadata {
  return {
    title: `WIT Electrical Posts`,
  }
}

import type { ArchiveBlock as ArchiveBlockProps, Post } from '@/payload-types'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'

import RichText from '@/components/RichText'
import { CollectionArchive } from '@/components/CollectionArchive'
import { BlockWrapper } from '@/components/BlockWrapper'
import type { CardPostData } from '@/components/Card'

export async function ArchiveBlock({
  id, className, backgroundVariant, colorTheme, backgroundImage, imageTextColor, blockId,
  categories, introContent, limit, populateBy, selectedDocs,
}: ArchiveBlockProps & { className?: string }) {
  let posts: CardPostData[]

  if (populateBy === 'selection') {
    posts = selectedDocs?.map(({ value }) => value).filter(
      (post): post is Post => post !== null && typeof post === 'object',
    ) ?? []
  } else {
    const payload = await getPayload({ config: configPromise })
    const categoryIds = categories?.map((category) => typeof category === 'object' ? category.id : category)
    const result = await payload.find({
      collection: 'posts',
      depth: 1,
      limit: limit || 3,
      sort: ['-publishedAt', '-createdAt'],
      overrideAccess: false,
      where: categoryIds?.length ? { categories: { in: categoryIds } } : undefined,
      select: {
        title: true,
        slug: true,
        categories: true,
        meta: true,
        heroImage: true,
        publishedAt: true,
      },
    })
    posts = result.docs
  }

  if (!posts.length) return null

  return (
    <BlockWrapper
      backgroundVariant={backgroundVariant}
      colorTheme={colorTheme}
      backgroundImage={backgroundImage}
      imageTextColor={imageTextColor}
      blockId={blockId ?? id}
      className={className}
    >
      <div className="container site-related-collection__heading">
        {introContent ? <RichText className="ms-0 max-w-[48rem]" data={introContent} enableGutter={false} /> : <h2>Articles</h2>}
        <Link href="/posts" className="site-action site-action--secondary">
          View all articles <ArrowUpRight size={17} aria-hidden="true" />
        </Link>
      </div>
      <CollectionArchive docs={posts} relationTo="posts" featureSinglePost />
    </BlockWrapper>
  )
}

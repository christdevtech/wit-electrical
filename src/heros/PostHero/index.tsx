import type { Post } from '@/payload-types'
import { formatEditorialDate } from '@/utilities/formatDateTime'
import { formatAuthors } from '@/utilities/formatAuthors'
import { HeroFrame } from '../HeroFrame'

export function PostHero({ post }: { post: Post }) {
  const categories = post.categories?.flatMap((category) =>
    category && typeof category === 'object' && category.title ? [category.title] : [],
  )
  const authors = post.populatedAuthors?.length ? formatAuthors(post.populatedAuthors) : ''

  const date = formatEditorialDate(post.publishedAt)

  return (
    <HeroFrame className="site-hero--detail" media={post.heroImage}>
      {Boolean(categories?.length) && <p className="site-eyebrow">{categories?.join(' · ')}</p>}
      <h1>{post.title}</h1>
      {(authors || date) && (
        <div className="site-hero__meta">
          {authors && <span>{authors}</span>}
          {date && (
            <time dateTime={post.publishedAt ?? undefined}>{date}</time>
          )}
        </div>
      )}
    </HeroFrame>
  )
}

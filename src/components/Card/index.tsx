import Link from 'next/link'
import { ArrowUpRight, BookOpen, Zap } from 'lucide-react'
import type { Post } from '@/payload-types'
import { Media } from '@/components/Media'
import { formatEditorialDate } from '@/utilities/formatDateTime'
import { cn } from '@/utilities/ui'

export type CardPostData = Pick<Post, 'slug' | 'categories' | 'meta' | 'title' | 'publishedAt' | 'heroImage'>
export type CardStyle = 'standard' | 'sharp' | 'glass'

export function Card({
  className,
  doc,
  relationTo,
  showCategories,
  title: titleFromProps,
  style = 'standard',
  featured = false,
}: {
  alignItems?: 'center'
  className?: string
  doc?: CardPostData
  relationTo?: 'posts' | 'services'
  showCategories?: boolean
  title?: string
  style?: CardStyle
  featured?: boolean
}) {
  const isService = relationTo === 'services'
  const title = titleFromProps || doc?.title
  const meta = doc?.meta
  const images = isService ? [doc?.heroImage, meta?.image] : [meta?.image, doc?.heroImage]
  const image = images.find((value) => value && typeof value === 'object')
  const categories = showCategories ? doc?.categories?.flatMap((category) =>
    category && typeof category === 'object' && category.title ? [category.title] : []) : []
  const href = title && doc?.slug && relationTo ? '/' + relationTo + '/' + doc.slug : undefined
  const dateLabel = !isService ? formatEditorialDate(doc?.publishedAt) : undefined
  const PlaceholderIcon = isService ? Zap : BookOpen

  return (
    <article className={cn(
      'site-collection-card site-panel',
      isService ? 'site-collection-card--service' : 'site-collection-card--post',
      style !== 'standard' && 'site-collection-card--' + style,
      featured && 'site-collection-card--featured',
      className,
    )}>
      <div className="site-collection-card__image">
        {image && typeof image === 'object' ? (
          <Media resource={image} htmlElement={null} pictureClassName="absolute inset-0" fill imgClassName="object-cover"
            size={featured
              ? '(min-width: 1280px) 620px, (min-width: 768px) 50vw, 100vw'
              : '(min-width: 1280px) 400px, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw'} />
        ) : <PlaceholderIcon size={36} strokeWidth={1.4} aria-hidden="true" />}
      </div>
      <div className="site-collection-card__copy">
        {(Boolean(categories?.length) || dateLabel) && (
          <div className="site-collection-card__meta">
            {Boolean(categories?.length) && <span className="site-collection-card__category">{categories?.join(' · ')}</span>}
            {dateLabel && <time dateTime={doc?.publishedAt ?? undefined}>{dateLabel}</time>}
          </div>
        )}
        {title && (
          <h3>{href ? <Link href={href} className="site-collection-card__link">{title}</Link> : title}</h3>
        )}
        {meta?.description && <p className={cn(!featured && 'line-clamp-3')}>{meta.description}</p>}
        {href && (
          <div className="site-collection-card__footer" aria-hidden="true">
            <span>{isService ? 'Explore service' : 'Read article'}</span>
            <span className="site-collection-card__arrow"><ArrowUpRight size={19} /></span>
          </div>
        )}
      </div>
    </article>
  )
}

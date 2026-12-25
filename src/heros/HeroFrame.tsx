import type { ReactNode } from 'react'
import type { Media as MediaDocument } from '@/payload-types'
import { Media } from '@/components/Media'
import RichText from '@/components/RichText'
import { cn } from '@/utilities/ui'

export function HeroFrame({
  children,
  media,
  detail,
  light = false,
  cover = !light,
  className,
}: {
  children: ReactNode
  media?: MediaDocument | string | null
  detail?: ReactNode
  light?: boolean
  cover?: boolean
  className?: string
}) {
  const image = media && typeof media === 'object' ? media : undefined
  const hasCover = Boolean(cover && image)

  return (
    <section className={cn('site-hero', light && 'site-hero--light', hasCover && 'site-hero--cover', className)}>
      <div className={hasCover ? undefined : 'container'}>
        <div className={cn('site-hero__frame', (image || detail) && 'site-hero__frame--split', image && detail && 'site-hero__frame--note')}>
          <div className={hasCover ? 'container' : undefined}>
            <div className="site-hero__copy">{children}</div>
          </div>
          {(image || detail) && (
            <figure className="site-hero__media">
              {image && (
                <div className="site-hero__image">
                  <Media
                    resource={image}
                    fill
                    priority
                    size={hasCover ? '100vw' : '(min-width: 1024px) 43vw, 100vw'}
                    imgClassName="object-cover"
                  />
                  {detail}
                </div>
              )}
              {!image && detail}
              {image?.caption && (
                <figcaption>
                  <RichText data={image.caption} enableGutter={false} />
                </figcaption>
              )}
            </figure>
          )}
        </div>
      </div>
    </section>
  )
}

import type { TestimonialsBlock as Props } from '@/payload-types'
import { Quote } from 'lucide-react'
import { BlockWrapper } from '@/components/BlockWrapper'
import { Media } from '@/components/Media'
import RichText from '@/components/RichText'
import { cn } from '@/utilities/ui'

export function TestimonialsBlock({ title, testimonials, className, id, blockId, ...background }:
Props & { className?: string }) {
  return (
    <BlockWrapper {...background} blockId={blockId ?? id} className={cn('site-block', className)}>
      <div className="container">
        {title && <h2 className="site-title site-section-heading">{title}</h2>}
        <div className="site-card-grid">
          {testimonials?.map(({ id, quote, image, clientName, rating }, index) => (
            <figure className="site-panel site-quote" key={id ?? index}>
              <Quote size={24} aria-hidden="true" />
              <blockquote><RichText data={quote} enableGutter={false} /></blockquote>
              <figcaption>
                {image && typeof image === 'object' && (
                  <Media className="site-quote__avatar" resource={image} fill imgClassName="object-cover" />
                )}
                <div>
                  <strong>{clientName}</strong>
                  {Boolean(rating) && (
                    <span className="site-quote__rating" aria-label={rating + ' out of 5 stars'}>
                      {Array.from({ length: Math.min(5, rating ?? 0) }, () => '★').join('')}
                    </span>
                  )}
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </BlockWrapper>
  )
}

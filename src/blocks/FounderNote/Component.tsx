import type { FounderNoteBlock } from '@/payload-types'
import { Quote } from 'lucide-react'
import { Media } from '@/components/Media'
import { BlockWrapper } from '@/components/BlockWrapper'
import RichText from '@/components/RichText'
import { cn } from '@/utilities/ui'

export function FounderNoteBlockComponent({
  className, sectionTitle, sectionDescription, founderPhoto, founderName, founderPosition,
  founderMessage, signatureImage, imagePosition, ...background
}: FounderNoteBlock & { className?: string }) {
  const photo = founderPhoto && typeof founderPhoto === 'object' ? founderPhoto : undefined

  return (
    <BlockWrapper {...background} className={className}>
      <div className="container">
        {(sectionTitle || sectionDescription) && (
          <div className="site-intro">
            {sectionTitle && <h2 className="site-title">{sectionTitle}</h2>}
            {sectionDescription && <p>{sectionDescription}</p>}
          </div>
        )}
        <figure className={cn('site-panel site-founder', photo && 'site-founder--photo')}>
          <div className={cn('site-founder__copy', imagePosition === 'left' && 'lg:order-2')}>
            <Quote size={26} aria-hidden="true" />
            <blockquote><RichText data={founderMessage} enableGutter={false} /></blockquote>
            <figcaption>
              {signatureImage && typeof signatureImage === 'object' && (
                <Media resource={signatureImage} imgClassName="h-10 w-auto object-contain object-left" />
              )}
              {founderName && <strong>{founderName}</strong>}
              {founderPosition && <span>{founderPosition}</span>}
            </figcaption>
          </div>
          {photo && (
            <div className="site-founder__media">
              <Media resource={photo} fill imgClassName="object-cover object-top"
                size="(min-width: 1024px) 40vw, 100vw" />
            </div>
          )}
        </figure>
      </div>
    </BlockWrapper>
  )
}

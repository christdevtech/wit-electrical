import type { MissionVisionBlock } from '@/payload-types'
import { Media } from '@/components/Media'
import RichText from '@/components/RichText'
import { BlockWrapper } from '@/components/BlockWrapper'
import { cn } from '@/utilities/ui'

export function MissionVisionBlockComponent({
  className, missionTitle, missionContent, missionImage, visionTitle, visionContent, visionImage,
  layout, missionVisionTitle, mainDescription, ...background
}: MissionVisionBlock & { className?: string }) {
  const sections = [
    { title: missionTitle, content: missionContent, image: missionImage },
    { title: visionTitle, content: visionContent, image: visionImage },
  ]

  return (
    <BlockWrapper {...background} className={className}>
      <div className="container">
        {(missionVisionTitle || mainDescription) && (
          <div className="site-intro">
            {missionVisionTitle && <h2 className="site-title">{missionVisionTitle}</h2>}
            {mainDescription && <p>{mainDescription}</p>}
          </div>
        )}
        <div className={cn('grid gap-5', layout !== 'stacked' && 'md:grid-cols-2')}>
          {sections.map(({ title, content, image }, index) => (
            <article className="site-panel site-content-card" key={index}>
              {image && typeof image === 'object' && (
                <div className="site-inset-media">
                  <Media resource={image} fill imgClassName="object-cover" size="(min-width:768px) 48vw, 100vw" />
                </div>
              )}
              {title && <h3>{title}</h3>}
              {content && <RichText data={content} enableGutter={false} />}
            </article>
          ))}
        </div>
      </div>
    </BlockWrapper>
  )
}

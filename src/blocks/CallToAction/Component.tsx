import type { CallToActionBlock as Props } from '@/payload-types'
import RichText from '@/components/RichText'
import { ActionLinks } from '@/components/Link/ActionLinks'
import { BlockWrapper } from '@/components/BlockWrapper'
import { cn } from '@/utilities/ui'

export function CallToActionBlock({
  links, richText, className, inlineBlock, ...background
}: Props & { className?: string; inlineBlock?: boolean }) {
  return (
    <BlockWrapper {...background} className={className}>
      <div className={cn(!inlineBlock && 'container', inlineBlock && 'my-6')}>
        <div className="site-cta">
          <div className="site-cta__copy">
            {richText && <RichText data={richText} enableGutter={false} />}
          </div>
          <ActionLinks links={links} />
        </div>
      </div>
    </BlockWrapper>
  )
}

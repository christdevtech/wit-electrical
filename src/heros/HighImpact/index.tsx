import type { Page } from '@/payload-types'
import { ActionLinks } from '@/components/Link/ActionLinks'
import RichText from '@/components/RichText'
import { HeroFrame } from '../HeroFrame'

export function HighImpactHero({ links, media, richText }: Page['hero']) {
  return (
    <HeroFrame media={media}>
      {richText && <RichText data={richText} enableGutter={false} />}
      <ActionLinks links={links} />
    </HeroFrame>
  )
}

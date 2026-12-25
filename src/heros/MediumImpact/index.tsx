import type { Page } from '@/payload-types'
import { ActionLinks } from '@/components/Link/ActionLinks'
import RichText from '@/components/RichText'
import { HeroFrame } from '../HeroFrame'

export function MediumImpactHero({ links, media, richText }: Page['hero']) {
  return (
    <HeroFrame media={media} light>
      {richText && <RichText data={richText} enableGutter={false} />}
      <ActionLinks links={links} />
    </HeroFrame>
  )
}

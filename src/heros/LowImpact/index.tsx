import type { ReactNode } from 'react'
import type { Page } from '@/payload-types'
import { ActionLinks } from '@/components/Link/ActionLinks'
import RichText from '@/components/RichText'
import { HeroFrame } from '../HeroFrame'

type Props = { children?: ReactNode; richText?: Page['hero']['richText']; links?: Page['hero']['links'] }

export function LowImpactHero({ children, richText, links }: Props) {
  return (
    <HeroFrame light>
      {children || (richText && <RichText data={richText} enableGutter={false} />)}
      <ActionLinks links={links} />
    </HeroFrame>
  )
}

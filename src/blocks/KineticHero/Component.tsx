import type { KineticHeroBlock } from '@/payload-types'
import { ActionLinks } from '@/components/Link/ActionLinks'
import RichText from '@/components/RichText'
import { HeroFrame } from '@/heros/HeroFrame'

export function KineticHeroComponent({
  headline, subheadline, links, floatingGlassCard, heroImage, className,
}: KineticHeroBlock & { className?: string }) {
  const detail = floatingGlassCard?.title && (
    <div className="site-hero__note">
      <span>{floatingGlassCard.title}</span>
      {floatingGlassCard.stats && <strong>{floatingGlassCard.stats}</strong>}
    </div>
  )

  return (
    <HeroFrame media={heroImage} detail={detail} className={className}>
      <h1>{headline}</h1>
      {subheadline && <RichText data={subheadline} enableGutter={false} />}
      <ActionLinks links={links} />
    </HeroFrame>
  )
}

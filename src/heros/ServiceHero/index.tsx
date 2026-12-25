import type { Service } from '@/payload-types'
import { HeroFrame } from '../HeroFrame'

export function ServiceHero({ service }: { service: Service }) {
  return (
    <HeroFrame className="site-hero--detail" media={service.heroImage}>
      <h1>{service.title}</h1>
      {service.meta?.description && <p>{service.meta.description}</p>}
    </HeroFrame>
  )
}

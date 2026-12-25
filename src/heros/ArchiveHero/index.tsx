import { getCachedGlobal } from '@/utilities/getGlobals'
import { HeroFrame } from '../HeroFrame'

export async function ArchiveHero({ type }: { type: 'services' | 'posts' }) {
  const archive = await getCachedGlobal('archive-hero', 1)()
  const hero = type === 'services' ? archive?.servicesHero : archive?.postsHero

  return (
    <HeroFrame className="site-hero--archive" media={hero?.heroImage}>
      <h1>{hero?.title || (type === 'services' ? 'Our Services' : 'Posts')}</h1>
      {hero?.description && <p>{hero.description}</p>}
    </HeroFrame>
  )
}

import type { Metadata } from 'next'
import type { Service } from '@/payload-types'

import { RelatedCollection } from '@/components/CollectionArchive/RelatedCollection'
import { PayloadRedirects } from '@/components/PayloadRedirects'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import { draftMode } from 'next/headers'
import { cache } from 'react'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import RichText from '@/components/RichText'

import { ServiceHero } from '@/heros/ServiceHero'
import { generateMeta } from '@/utilities/generateMeta'
import PageClient from './page.client'
import { LivePreviewListener } from '@/components/LivePreviewListener'

export const dynamic = 'force-dynamic'

type Args = {
  params: Promise<{
    slug?: string
  }>
}

export default async function ServicePage({ params: paramsPromise }: Args) {
  const { isEnabled: draft } = await draftMode()
  const { slug = '' } = await paramsPromise
  const url = '/services/' + slug
  const service = await queryServiceBySlug({ slug })

  if (!service) return <PayloadRedirects url={url} />

  const related = service.relatedServices?.filter(
    (item): item is Service => typeof item === 'object' && item !== null && item.id !== service.id,
  ) ?? []

  return (
    <main>
      <PageClient />
      <PayloadRedirects disableNotFound url={url} />
      {draft && <LivePreviewListener />}

      <article className="site-detail">
        <ServiceHero service={service} />
        <div className="container">
          <div className="site-detail__content">
            <Link href="/services" className="site-detail__back">
              <ArrowLeft size={18} aria-hidden="true" /> All services
            </Link>
            <RichText className="site-detail__body" data={service.content} enableGutter={false} />
          </div>
        </div>
      </article>

      <RelatedCollection docs={related} collection="services" />
    </main>
  )
}

export async function generateMetadata({ params: paramsPromise }: Args): Promise<Metadata> {
  const { slug = '' } = await paramsPromise
  const service = await queryServiceBySlug({ slug })

  return generateMeta({ doc: service, path: '/services/' + slug })
}

const queryServiceBySlug = cache(async ({ slug }: { slug: string }) => {
  const { isEnabled: draft } = await draftMode()

  const payload = await getPayload({ config: configPromise })

  const result = await payload.find({
    collection: 'services',
    draft,
    limit: 1,
    overrideAccess: draft,
    pagination: false,
    where: {
      slug: {
        equals: slug,
      },
    },
  })

  return result.docs?.[0] || null
})
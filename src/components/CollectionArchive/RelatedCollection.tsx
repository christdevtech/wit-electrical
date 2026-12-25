import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { Card, type CardPostData } from '@/components/Card'
import { cn } from '@/utilities/ui'

export function RelatedCollection({ docs, collection }: {
  docs: (CardPostData & { id: string })[]
  collection: 'posts' | 'services'
}) {
  if (!docs.length) return null

  const isService = collection === 'services'
  const heading = isService ? 'Other electrical services' : 'Related articles'
  const allLabel = isService ? 'View all services' : 'View all articles'

  return (
    <section className="site-block site-related-collection site-pattern--dots" aria-labelledby={'related-' + collection}>
      <div className="container">
        <div className="site-related-collection__heading">
          <h2 id={'related-' + collection}>{heading}</h2>
          <Link href={'/' + collection} className="site-action site-action--secondary">
            {allLabel} <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        </div>
        <div className={cn('grid gap-4 sm:grid-cols-2 lg:gap-6', docs.length > 2 && 'lg:grid-cols-3')}>
          {docs.map((doc) => <Card key={doc.id} doc={doc} relationTo={collection} showCategories={!isService} />)}
        </div>
      </div>
    </section>
  )
}

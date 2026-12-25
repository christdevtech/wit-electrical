import { cn } from '@/utilities/ui'
import { Card, type CardPostData } from '@/components/Card'

export type Props = {
  className?: string
  docs: CardPostData[]
  relationTo: 'posts' | 'services'
  featureSinglePost?: boolean
}

export function CollectionArchive({ className, docs, relationTo, featureSinglePost = false }: Props) {
  const featured = relationTo === 'posts' && featureSinglePost && docs.length === 1

  return (
    <div className={cn('container site-collection-archive', className)}>
      <div className={cn('grid gap-4 lg:gap-6', !featured && 'sm:grid-cols-2 lg:grid-cols-3')}>
        {docs.map((doc, index) => (
          <Card key={doc.slug || index} doc={doc} relationTo={relationTo} showCategories featured={featured} />
        ))}
      </div>
    </div>
  )
}

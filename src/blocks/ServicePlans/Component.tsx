import type { ServicePlansBlock } from '@/payload-types'
import { CMSLink } from '@/components/Link'
import { cn } from '@/utilities/ui'
import { Check } from 'lucide-react'

export function ServicePlansComponent({ title, subtitle, plans, className }:
ServicePlansBlock & { className?: string }) {
  return (
    <section className={className}>
      <div className="container">
        <div className="site-intro">
          <h2 className="site-title">{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
        <div className="site-card-grid">
          {plans?.map(({ id, name, description, price, isPopular, features, actionLink }, index) => (
            <article className={cn('site-panel site-content-card site-plan', isPopular && 'site-plan--featured')}
              key={id ?? index}>
              <h3>{name}</h3>
              {isPopular && <p className="site-eyebrow">Recommended</p>}
              {description && <p>{description}</p>}
              {price && <strong className="site-plan__price">{price}</strong>}
              {Boolean(features?.length) && (
                <ul className="site-plan__features">
                  {features?.map(({ id, feature }, index) => (
                    <li key={id ?? index}><Check size={17} aria-hidden="true" />{feature}</li>
                  ))}
                </ul>
              )}
              {actionLink && (
                <CMSLink {...actionLink} appearance="inline"
                  className={cn('site-action', !isPopular && 'site-action--secondary')} />
              )}
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

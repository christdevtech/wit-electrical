import type { KineticCTABlock } from '@/payload-types'
import { ActionLinks } from '@/components/Link/ActionLinks'

export function KineticCTAComponent({
  headline, description, links, className,
}: KineticCTABlock & { className?: string }) {
  return (
    <section className={className}>
      <div className="container">
        <div className="site-cta">
          <div className="site-cta__copy">
            <h2 className="site-title">{headline}</h2>
            {description && <p>{description}</p>}
          </div>
          <ActionLinks links={links} />
        </div>
      </div>
    </section>
  )
}

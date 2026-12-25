import type { FeaturesChecklistBlock } from '@/payload-types'
import { Check } from 'lucide-react'
import { lucideIcons } from '@/utilities/lucideIcons'

export function FeaturesChecklistComponent({
  title, content, checklist, className,
}: FeaturesChecklistBlock & { className?: string }) {
  return (
    <section className={className}>
      <div className="container site-split">
        <div className="site-intro">
          <h2 className="site-title">{title}</h2>
          {content && <p>{content}</p>}
        </div>
        <ul className="site-feature-list">
          {checklist?.map(({ id, title, description, icon }, index) => {
            const Icon = (icon && lucideIcons[icon as keyof typeof lucideIcons]) || Check
            return (
              <li className="site-panel" key={id ?? index}>
                <span className="site-icon"><Icon size={22} aria-hidden="true" /></span>
                <div>
                  <h3>{title}</h3>
                  {description && <p>{description}</p>}
                </div>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}

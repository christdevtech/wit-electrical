import type { ProcessStepsBlock } from '@/payload-types'
import { lucideIcons } from '@/utilities/lucideIcons'

export function ProcessStepsComponent({ title, description, steps, className }:
ProcessStepsBlock & { className?: string }) {
  return (
    <section className={className}>
      <div className="container">
        <div className="site-intro">
          <h2 className="site-title">{title}</h2>
          {description && <p>{description}</p>}
        </div>
        <ol className="site-card-grid site-steps">
          {steps?.map(({ id, title, description, icon }, index) => {
            const Icon = icon ? lucideIcons[icon as keyof typeof lucideIcons] : undefined
            return (
              <li key={id ?? index} className="site-panel site-content-card">
                <div className="site-steps__label">
                  <span>{String(index + 1).padStart(2, '0')}</span>
                  {Icon && <Icon size={23} aria-hidden="true" />}
                </div>
                <h3>{title}</h3>
                {description && <p>{description}</p>}
              </li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}

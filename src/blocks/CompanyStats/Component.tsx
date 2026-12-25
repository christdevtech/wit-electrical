import type { CompanyStatsBlock } from '@/payload-types'
import { lucideIcons } from '@/utilities/lucideIcons'

export function CompanyStatsComponent({ title, stats, className }:
CompanyStatsBlock & { className?: string }) {
  if (!stats?.length && !title) return null

  return (
    <section className={className}>
      <div className="container">
        {title && <h2 className="site-title site-section-heading">{title}</h2>}
        <dl className="site-stats">
          {stats?.map(({ id, label, value, icon }, index) => {
            const Icon = icon ? lucideIcons[icon as keyof typeof lucideIcons] : undefined
            return (
              <div key={id ?? index} className="site-panel">
                {Icon && <span className="site-icon"><Icon size={22} aria-hidden="true" /></span>}
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            )
          })}
        </dl>
      </div>
    </section>
  )
}

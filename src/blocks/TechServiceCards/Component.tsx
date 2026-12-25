import type { TechServiceCardsBlock } from '@/payload-types'
import { lucideIcons } from '@/utilities/lucideIcons'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'

export function TechServiceCardsComponent({ sectionTitle, terminalLabel, services, className }:
TechServiceCardsBlock & { className?: string }) {
  return (
    <section className={className}>
      <div className="container">
        <div className="site-intro">
          {terminalLabel && <p className="site-eyebrow">{terminalLabel}</p>}
          <h2 className="site-title">{sectionTitle}</h2>
        </div>
        <div className="site-card-grid">
          {services?.map(({ id, title, description, icon, technicalSpecs, linkUrl }, index) => {
            const Icon = icon ? lucideIcons[icon as keyof typeof lucideIcons] : undefined
            return (
              <article className="site-panel site-content-card" key={id ?? index}>
                {Icon && <span className="site-icon"><Icon size={23} aria-hidden="true" /></span>}
                <h3>{title}</h3>
                {description && <p>{description}</p>}
                {Boolean(technicalSpecs?.length) && (
                  <ul className="site-specs">
                    {technicalSpecs?.map(({ id, spec }, index) => <li key={id ?? index}>{spec}</li>)}
                  </ul>
                )}
                {linkUrl && <Link className="site-text-link" href={linkUrl}>
                  Explore service <ArrowUpRight size={17} aria-hidden="true" />
                </Link>}
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}

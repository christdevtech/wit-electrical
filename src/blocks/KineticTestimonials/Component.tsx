import type { KineticTestimonialsBlock } from '@/payload-types'
import { Quote } from 'lucide-react'

export function KineticTestimonialsComponent({ sectionTitle, subtitle, testimonials, className }:
KineticTestimonialsBlock & { className?: string }) {
  return (
    <section className={className}>
      <div className="container">
        <div className="site-intro">
          <h2 className="site-title">{sectionTitle}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
        <div className="site-card-grid">
          {testimonials?.map(({ id, quote, authorName, authorRole }, index) => (
            <figure className="site-panel site-quote" key={id ?? index}>
              <Quote size={24} aria-hidden="true" />
              <blockquote>{quote}</blockquote>
              <figcaption>
                <strong>{authorName}</strong>
                {authorRole && <span>{authorRole}</span>}
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  )
}

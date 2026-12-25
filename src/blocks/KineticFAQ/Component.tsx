import type { KineticFAQBlock } from '@/payload-types'
import { Plus } from 'lucide-react'

export function KineticFAQComponent({ title, faqs, className }: KineticFAQBlock & { className?: string }) {
  return (
    <section className={className}>
      <div className="container site-split">
        {title && <h2 className="site-title">{title}</h2>}
        <div className="site-accordion">
          {faqs?.map(({ id, question, answer }, index) => (
            <details key={id ?? index}>
              <summary>
                {question}
                <span className="site-icon"><Plus size={18} aria-hidden="true" /></span>
              </summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}

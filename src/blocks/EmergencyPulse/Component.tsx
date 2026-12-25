import type { EmergencyPulseBlock } from '@/payload-types'
import { ActionLinks } from '@/components/Link/ActionLinks'
import { Zap } from 'lucide-react'

export function EmergencyPulseComponent({
  pulseLabel, title, text, links, className,
}: EmergencyPulseBlock & { className?: string }) {
  return (
    <section className={className}>
      <div className="container">
        <div className="site-cta site-cta--emergency">
          <div className="site-cta__copy">
            {pulseLabel && <p className="site-eyebrow"><Zap size={16} aria-hidden="true" />{pulseLabel}</p>}
            <h2 className="site-title">{title}</h2>
            {text && <p>{text}</p>}
          </div>
          <ActionLinks links={links} />
        </div>
      </div>
    </section>
  )
}

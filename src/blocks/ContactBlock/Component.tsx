'use client'

import { useState } from 'react'
import { ArrowUpRight, Check, Copy, Mail, MapPin, Phone } from 'lucide-react'
import type { ContactBlock as Props } from '@/payload-types'
import { BlockWrapper } from '@/components/BlockWrapper'

export function ContactBlock({ title, address, phone, email, className, ...background }:
Props & { className?: string }) {
  const [feedback, setFeedback] = useState<{ label: string; copied: boolean }>()
  const methods = [
    { label: 'Address', value: address, Icon: MapPin, action: 'Open map',
      href: address && 'https://www.google.com/maps?q=' + encodeURIComponent(address), external: true },
    { label: 'Phone', value: phone, Icon: Phone, action: 'Call',
      href: phone && 'tel:' + phone.replace(/\s+/g, '') },
    { label: 'Email', value: email, Icon: Mail, action: 'Send email', href: email && 'mailto:' + email },
  ].filter(({ value }) => value)
  if (!methods.length) return null

  async function copy(label: string, value: string) {
    try {
      await navigator.clipboard.writeText(value)
      setFeedback({ label, copied: true })
    } catch {
      setFeedback({ label, copied: false })
    }
  }

  return (
    <BlockWrapper {...background} className={className}>
      <section className="container">
        {title && <h2 className="site-title site-section-heading">{title}</h2>}
        <div className="site-contact">
          {methods.map(({ label, value, Icon, action, href, external }) => (
            <article className="site-panel site-contact__item" key={label}>
              <span className="site-icon"><Icon size={21} aria-hidden="true" /></span>
              <h3>{label}</h3>
              <p>{value}</p>
              <div className="site-contact__actions">
                <a href={href || undefined} target={external ? '_blank' : undefined}
                  rel={external ? 'noopener noreferrer' : undefined}>
                  {action}<ArrowUpRight size={15} aria-hidden="true" />
                </a>
                <button type="button" onClick={() => void copy(label, value || '')}
                  aria-label={'Copy ' + label.toLowerCase()}>
                  {feedback?.label === label && feedback.copied ? <Check size={17} /> : <Copy size={17} />}
                </button>
              </div>
            </article>
          ))}
        </div>
        <p className="sr-only" role="status">
          {feedback && (feedback.copied ? feedback.label + ' copied.' : 'Could not copy ' + feedback.label.toLowerCase() + '.')}
        </p>
      </section>
    </BlockWrapper>
  )
}

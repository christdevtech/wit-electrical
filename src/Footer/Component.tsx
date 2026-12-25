import Link from 'next/link'
import { ArrowUpRight, Mail, MapPin, Phone } from 'lucide-react'
import type { Footer as FooterData } from '@/payload-types'
import { CMSLink } from '@/components/Link'
import { Logo } from '@/components/Logo/Logo'
import { ThemeSelector } from '@/providers/Theme/ThemeSelector'
import { businessContact } from '@/utilities/businessContact'
import { WhatsAppPopup } from './WhatsAppPopup'

export function Footer({ data, whatsapp }: { data: FooterData; whatsapp?: string }) {
  return (
    <>
      <footer className="site-footer mt-auto" data-theme="dark">
        <div className="container site-footer__inner">
          <div className="site-footer__main">
            <div className="site-footer__brand">
              <Link href="/" className="site-brand" aria-label="WIT Electrical home">
                <Logo src="/logo-light.svg" />
              </Link>
              <p>Electrical installations, maintenance and energy solutions for homes and businesses in Cameroon.</p>
            </div>
            <div>
              <h2>Explore</h2>
              <nav aria-label="Footer navigation" className="site-footer__links">
                <Link href="/services">Services</Link>
                <Link href="/posts">Blog</Link>
                {data.navItems?.map(({ id, link }, index) => <CMSLink key={id ?? index} {...link} />)}
              </nav>
            </div>
            <div>
              <h2>Get in touch</h2>
              <address className="site-footer__contact">
                <span><MapPin size={17} aria-hidden="true" /> {businessContact.location}</span>
                <a href={'tel:' + businessContact.phone}><Phone size={17} aria-hidden="true" /> {businessContact.phone}</a>
                <a href={'mailto:' + businessContact.email}><Mail size={17} aria-hidden="true" /> {businessContact.email}</a>
              </address>
            </div>
            <Link href="/contact" className="site-action site-footer__action">
              Discuss your project <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>
          <div className="site-footer__bottom">
            <span>© {new Date().getFullYear()} WIT Electrical</span>
            <ThemeSelector />
            <a href="https://christdev.com/" className="site-footer__credit">
              Powered by <strong>Christdev</strong> <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          </div>
        </div>
      </footer>
      {whatsapp && <WhatsAppPopup href={whatsapp} position={data.whatsappWidget?.position} />}
    </>
  )
}

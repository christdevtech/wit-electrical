'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Menu, Phone, X } from 'lucide-react'

import type { Header } from '@/payload-types'
import { Logo } from '@/components/Logo/Logo'
import { Media } from '@/components/Media'
import { businessContact } from '@/utilities/businessContact'
import { HeaderNav } from './Nav'

function Brand({ data, onClick }: { data: Header; onClick?: () => void }) {
  return (
    <Link href="/" onClick={onClick} className="site-brand" aria-label="WIT Electrical home">
      {data.lightModeLogo && typeof data.lightModeLogo === 'object' ? (
        <Media resource={data.lightModeLogo} priority className="dark:hidden" />
      ) : <Logo loading="eager" className="dark:hidden" />}
      {data.darkModeLogo && typeof data.darkModeLogo === 'object' ? (
        <Media resource={data.darkModeLogo} priority className="hidden dark:block" />
      ) : <Logo loading="eager" src="/logo-light.svg" className="hidden dark:block" />}
    </Link>
  )
}

export function HeaderClient({ data, whatsapp }: { data: Header; whatsapp?: string }) {
  const pathname = usePathname()
  const dialog = useRef<HTMLDialogElement>(null)
  const [isMenuOpen, setIsMenuOpen] = useState(false)

  function closeMenu() {
    dialog.current?.close()
  }

  useEffect(() => {
    closeMenu()
  }, [pathname])

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 768px)')
    desktop.addEventListener('change', closeMenu)
    return () => desktop.removeEventListener('change', closeMenu)
  }, [])

  return (
    <header className="site-header-bar">
      <div className="container site-header">
        <Brand data={data} />
        <div className="site-header__desktop hidden md:flex">
          <HeaderNav data={data} />
          <Link href="/contact" className="site-action site-header__cta">
            Get a quote <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </div>
        <button
          type="button"
          aria-expanded={isMenuOpen}
          aria-haspopup="dialog"
          aria-controls="mobile-navigation"
          className="site-header__menu-button md:hidden"
          onClick={() => { dialog.current?.showModal(); setIsMenuOpen(true) }}
        >
          <Menu size={20} aria-hidden="true" /> Menu
        </button>
      </div>

      <dialog
        ref={dialog}
        id="mobile-navigation"
        className="site-mobile-menu"
        aria-label="Site menu"
        onClose={() => setIsMenuOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) closeMenu()
        }}
      >
        <div className="site-mobile-menu__layout">
          <div className="site-mobile-menu__header">
            <Brand data={data} onClick={closeMenu} />
            <button type="button" className="site-header__menu-button" onClick={closeMenu} aria-label="Close menu" autoFocus>
              <X size={22} aria-hidden="true" />
            </button>
          </div>
          <HeaderNav data={data} mobile onNavigate={closeMenu} />
          <div className="site-mobile-menu__actions">
            {whatsapp && (
              <a href={whatsapp} className="site-action site-whatsapp-action" target="_blank" rel="noopener noreferrer" onClick={closeMenu}>
                Chat on WhatsApp <ArrowUpRight size={17} aria-hidden="true" />
              </a>
            )}
            <a href={'tel:' + businessContact.phone} className={whatsapp ? 'site-action site-action--secondary' : 'site-action'} onClick={closeMenu}>
              <Phone size={17} aria-hidden="true" /> Call WIT Electrical
            </a>
          </div>
        </div>
      </dialog>
    </header>
  )
}

'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ChevronRight, Search } from 'lucide-react'
import type { Header } from '@/payload-types'
import { CMSLink } from '@/components/Link'
import { cn } from '@/utilities/ui'

export function HeaderNav({ data, mobile, onNavigate }: { data: Header; mobile?: boolean; onNavigate?: () => void }) {
  const pathname = usePathname()

  return (
    <nav aria-label="Main navigation" className={cn('site-navigation', mobile && 'site-navigation--mobile')}>
      {data.navItems?.map(({ id, link }) => {
        const { reference } = link
        const href = link.type === 'reference' && reference?.value && typeof reference.value === 'object'
          ? (reference.relationTo === 'pages' ? '/' : '/' + reference.relationTo + '/') + reference.value.slug
          : link.url
        const isActive = pathname === href || Boolean(href && href !== '/' && pathname?.startsWith(href + '/'))

        return (
          <CMSLink key={id ?? href} {...link} appearance="inline" onClick={onNavigate}
            className={cn('site-navigation__link', isActive && 'site-navigation__link--active')}
            aria-current={isActive ? 'page' : undefined}>
            {link.label}
            {mobile && <ChevronRight size={18} aria-hidden="true" className="site-navigation__chevron" />}
          </CMSLink>
        )
      })}
      <Link href="/search" onClick={onNavigate} className="site-navigation__search" aria-label="Search">
        <Search size={19} aria-hidden="true" />
        {mobile && <span>Search</span>}
      </Link>
    </nav>
  )
}

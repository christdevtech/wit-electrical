import type { ComponentProps } from 'react'
import { CMSLink } from './index'

type Action = { id?: string | null; link: ComponentProps<typeof CMSLink> }

export function ActionLinks({ links }: { links?: Action[] | null }) {
  const actions = links?.filter(({ link }) => link.url || Boolean(link.reference?.value && typeof link.reference.value === 'object'))
  if (!actions?.length) return null

  return (
    <div className="site-actions">
      {actions.map(({ id, link }, index) => (
        <CMSLink
          key={id ?? index}
          {...link}
          appearance="inline"
          className={index === 0 ? 'site-action' : 'site-action site-action--secondary'}
        />
      ))}
    </div>
  )
}

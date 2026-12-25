import clsx from 'clsx'
import React from 'react'

interface Props {
  className?: string
  loading?: 'lazy' | 'eager'
  priority?: 'auto' | 'high' | 'low'
  theme?: string | null
}

export const Logo = (props: Props) => {
  const { loading: loadingFromProps, priority: priorityFromProps, className } = props

  const loading = loadingFromProps || 'lazy'
  const priority = priorityFromProps || 'low'

  return (
    /* eslint-disable @next/next/no-img-element */
    <img
      alt="GSC Logo"
      width={300}
      height={113}
      loading={loading}
      fetchPriority={priority}
      decoding="async"
      className={clsx('w-[300px] h-[113px]', className)}
      src={'/logo.png'}
    />
  )
}

export default Logo

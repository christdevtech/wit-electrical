import React from 'react'
import { cn } from '@/utilities/ui'
import { Media } from '@/components/Media'
import { gradientByTheme } from '@/utilities/background'

type Props = {
  backgroundVariant?: 'color' | 'image'
  colorTheme?: string | null
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  backgroundImage?: any
  imageTextColor?: 'white' | 'black' | null
  blockId?: string | null
  className?: string
  children: React.ReactNode
}

export const BlockWrapper: React.FC<Props> = ({
  backgroundVariant,
  colorTheme,
  backgroundImage,
  imageTextColor,
  blockId,
  className,
  children,
}) => {
  const bgClass = backgroundVariant === 'color' ? gradientByTheme[colorTheme || 'default'] : ''
  const textClass =
    backgroundVariant === 'image'
      ? imageTextColor === 'black'
        ? 'text-black'
        : 'text-white'
      : ''

  return (
    <div
      className={cn(bgClass, textClass, 'relative isolate overflow-hidden', className)}
      data-block-background={backgroundVariant}
      id={blockId ? `block-${blockId}` : undefined}
    >
      {backgroundVariant === 'image' && backgroundImage && typeof backgroundImage === 'object' && (
        <>
          <Media fill className="absolute inset-0 -z-10 pointer-events-none" imgClassName="object-cover" resource={backgroundImage} />
          <div className={cn('absolute inset-0 -z-10 pointer-events-none', imageTextColor === 'black' ? 'bg-white/70' : 'bg-slate-950/65')} />
        </>
      )}
      {children}
    </div>
  )
}

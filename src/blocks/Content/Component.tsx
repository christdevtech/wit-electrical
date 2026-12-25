import { cn } from '@/utilities/ui'
import React from 'react'
import RichText from '@/components/RichText'
import type { ContentBlock as ContentBlockProps } from '@/payload-types'
import { CMSLink } from '../../components/Link'
import { BlockWrapper } from '@/components/BlockWrapper'

type Props = ContentBlockProps & {
  className?: string
  backgroundVariant?: 'color' | 'image'
  colorTheme?: string | null
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  backgroundImage?: any
  imageTextColor?: 'white' | 'black' | null
  blockId?: string | null
}

export const ContentBlock: React.FC<Props> = (props) => {
  const {
    columns,
    className,
    backgroundVariant,
    colorTheme,
    backgroundImage,
    imageTextColor,
    blockId,
  } = props

  const colsSpanClasses = {
    full: '12',
    half: '6',
    oneThird: '4',
    twoThirds: '8',
  }

  return (
    <BlockWrapper
      backgroundVariant={backgroundVariant}
      colorTheme={colorTheme}
      backgroundImage={backgroundImage}
      imageTextColor={imageTextColor}
      blockId={blockId}
      className={className}
    >
      <div className="container my-16">
        <div className="site-content-columns grid grid-cols-4 lg:grid-cols-12 gap-y-8 gap-x-16">
          {columns &&
            columns.length > 0 &&
            columns.map((col, index) => {
              const { enableLink, link, richText, size } = col

              return (
                <div
                  className={cn(`col-span-4 lg:col-span-${colsSpanClasses[size!]}`, {
                    'md:col-span-2': size !== 'full',
                  })}
                  key={index}
                >
                  {richText && <RichText data={richText} enableGutter={false} />}

                  {enableLink && <CMSLink {...link} />}
                </div>
              )
            })}
        </div>
      </div>
    </BlockWrapper>
  )
}

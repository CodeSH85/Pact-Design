import { type HTMLAttributes } from 'react'
import { clsx } from 'clsx'
import {
  getSeparatorProps,
  type SeparatorEmphasis,
  type SeparatorOrientation
} from '@pact-design/core/separator'

export type { SeparatorEmphasis, SeparatorOrientation }

export interface SeparatorProps extends HTMLAttributes<HTMLElement> {
  orientation?: SeparatorOrientation
  emphasis?: SeparatorEmphasis
  decorative?: boolean
  elementType?: 'hr' | 'div' | 'span'
}

export function Separator({
  orientation = 'horizontal',
  emphasis = 'subtle',
  decorative = false,
  elementType,
  className,
  ...props
}: SeparatorProps) {
  const Tag = elementType ?? (orientation === 'horizontal' ? 'hr' : 'div')
  const coreProps = getSeparatorProps({
    orientation,
    emphasis,
    decorative,
    elementType: Tag
  })

  return (
    <Tag
      {...coreProps}
      className={clsx('pd-separator', className)}
      {...props}
    />
  )
}

export default Separator

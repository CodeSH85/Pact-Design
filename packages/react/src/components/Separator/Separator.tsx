import { forwardRef, type HTMLAttributes } from 'react'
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

export const Separator = forwardRef<HTMLElement, SeparatorProps>(function Separator(
  {
    orientation = 'horizontal',
    emphasis = 'subtle',
    decorative = false,
    elementType,
    className,
    ...props
  },
  ref
) {
  const Tag = elementType ?? (orientation === 'horizontal' ? 'hr' : 'div')
  const coreProps = getSeparatorProps({
    orientation,
    emphasis,
    decorative,
    elementType: Tag
  })

  return (
    <Tag
      ref={ref as never}
      {...coreProps}
      className={clsx('pd-separator', className)}
      {...props}
    />
  )
})

export default Separator

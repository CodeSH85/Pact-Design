import { forwardRef, type CSSProperties, type HTMLAttributes, type ReactNode } from 'react'
import { clsx } from 'clsx'
import {
  formatBadgeContent as formatCoreBadgeContent,
  formatBadgeOffsetValue,
  resolveBadgePlacement,
  type BadgeLogicalPlacement,
  type BadgeOffset,
  type BadgeOverlap,
  type BadgePhysicalPlacement,
  type BadgePlacement
} from '@pact-design/core/utils'
import { dataAttrs } from '../../internal/index.ts'
import { type PactColor, type PactVariant } from '../../utils/index.ts'

export type BadgeColor = PactColor
export type BadgeVariant = Extract<PactVariant, 'solid' | 'subtle' | 'outline'>
export type BadgeSize = 'xs' | 'sm' | 'md'

export type {
  BadgeLogicalPlacement,
  BadgeOffset,
  BadgeOverlap,
  BadgePhysicalPlacement,
  BadgePlacement
}

export { resolveBadgePlacement }

function formatOffsetValue(value: number | string): string {
  return formatBadgeOffsetValue(value)
}

export function formatBadgeContent(content: ReactNode, max: number): ReactNode {
  return formatCoreBadgeContent(content, max)
}

export interface BadgeProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'content' | 'color'> {
  color?: BadgeColor
  variant?: BadgeVariant
  size?: BadgeSize
  content?: ReactNode
  dot?: boolean
  max?: number
  showZero?: boolean
  invisible?: boolean
  placement?: BadgePlacement
  overlap?: BadgeOverlap
  offset?: BadgeOffset
  badgeClassName?: string
  badgeProps?: HTMLAttributes<HTMLSpanElement>
  children: ReactNode
}

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(function Badge(
  {
    color = 'neutral',
    variant = 'solid',
    size = 'sm',
    content,
    dot = false,
    max = 99,
    showZero = false,
    invisible = false,
    placement = 'top-end',
    overlap = 'rectangular',
    offset,
    badgeClassName,
    badgeProps,
    className,
    style,
    children,
    ...props
  },
  ref
) {
  const resolvedPlacement = resolveBadgePlacement(placement)

  const isNumericZero = typeof content === 'number' && content === 0
  const isNonFiniteNumber = typeof content === 'number' && !Number.isFinite(content)
  const isEmptyContent =
    content === undefined ||
    content === null ||
    content === false ||
    content === ''

  const autoHidden = !dot && (
    isNonFiniteNumber ||
    (isNumericZero && !showZero) ||
    isEmptyContent
  )
  const isInvisible = invisible || autoHidden
  const displayContent = dot ? null : formatBadgeContent(content, max)

  const offsetStyle: CSSProperties | undefined = offset
    ? ({
      '--pd-badge-offset-x': formatOffsetValue(offset[0]),
      '--pd-badge-offset-y': formatOffsetValue(offset[1])
    } as CSSProperties)
    : undefined

  const {
    className: innerClassName,
    style: innerStyle,
    ...restBadgeProps
  } = badgeProps ?? {}

  return (
    <span
      ref={ref}
      className={clsx('pd-badge-anchor', className)}
      style={style}
      {...props}
    >
      {children}
      <span
        {...dataAttrs({
          color,
          variant,
          size,
          dot,
          placement: resolvedPlacement,
          overlap,
          invisible: isInvisible
        })}
        aria-hidden={isInvisible || undefined}
        className={clsx('pd-badge', badgeClassName, innerClassName)}
        style={offsetStyle || innerStyle ? { ...offsetStyle, ...innerStyle } : undefined}
        {...restBadgeProps}
      >
        {displayContent}
      </span>
    </span>
  )
})

export default Badge

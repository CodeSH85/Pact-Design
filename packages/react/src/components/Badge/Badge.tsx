import { type CSSProperties, type HTMLAttributes, type ReactNode } from 'react'
import { clsx } from 'clsx'
import { dataAttrs } from '../../internal/index.ts'
import { type PactColor, type PactVariant } from '../../utils/index.ts'

export type BadgeColor = PactColor
export type BadgeVariant = Extract<PactVariant, 'solid' | 'subtle' | 'outline'>
export type BadgeSize = 'xs' | 'sm' | 'md'

export type BadgeLogicalPlacement =
  | 'top-end'
  | 'top-start'
  | 'bottom-end'
  | 'bottom-start'
  | 'top'
  | 'bottom'
  | 'start'
  | 'end'

export type BadgePhysicalPlacement =
  | 'top-right'
  | 'top-left'
  | 'bottom-right'
  | 'bottom-left'
  | 'right'
  | 'left'

export type BadgePlacement = BadgeLogicalPlacement | BadgePhysicalPlacement
export type BadgeOverlap = 'rectangular' | 'circular'
export type BadgeOffset = readonly [number | string, number | string]

const PLACEMENT_ALIASES: Record<BadgePlacement, BadgeLogicalPlacement> = {
  'top-end': 'top-end',
  'top-start': 'top-start',
  'bottom-end': 'bottom-end',
  'bottom-start': 'bottom-start',
  top: 'top',
  bottom: 'bottom',
  start: 'start',
  end: 'end',
  'top-right': 'top-end',
  'top-left': 'top-start',
  'bottom-right': 'bottom-end',
  'bottom-left': 'bottom-start',
  right: 'end',
  left: 'start'
}

export function resolveBadgePlacement(placement: BadgePlacement = 'top-end'): BadgeLogicalPlacement {
  return PLACEMENT_ALIASES[placement] ?? 'top-end'
}

function formatOffsetValue(value: number | string): string {
  return typeof value === 'number' ? `${value}px` : value
}

export function formatBadgeContent(content: ReactNode, max: number): ReactNode {
  if (typeof content !== 'number') {
    return content
  }
  if (!Number.isFinite(content)) {
    return null
  }
  if (Number.isFinite(max) && max >= 0 && content > max) {
    return `${max}+`
  }
  return content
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

export function Badge({
  color = 'primary',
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
}: BadgeProps) {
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
}

export default Badge

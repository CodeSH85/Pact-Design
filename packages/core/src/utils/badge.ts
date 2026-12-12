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

export function formatBadgeOffsetValue(value: number | string): string {
  return typeof value === 'number' ? `${value}px` : value
}

export function formatBadgeContent<T>(content: T, max: number): T | string | null {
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

import {
  getPlacement,
  getPlacementSide,
  getPlacementStyles,
  type Placement,
  type PlacementSide,
  type PositioningOptions
} from '@zag-js/popper'

export type FloatingPlacement = Placement
export type FloatingSide = PlacementSide

export interface TrackFloatingOptions {
  placement?: FloatingPlacement
  offset?: number
  crossOffset?: number
  strategy?: 'absolute' | 'fixed'
  sameWidth?: boolean
  flip?: boolean
  slide?: boolean
  onPlacementChange?: (placement: FloatingPlacement, side: FloatingSide) => void
}

const SPACE_PLACEMENT_MAP: Record<string, FloatingPlacement> = {
  'top start': 'top-start',
  'top end': 'top-end',
  'bottom start': 'bottom-start',
  'bottom end': 'bottom-end',
  'left top': 'left-start',
  'left bottom': 'left-end',
  'right top': 'right-start',
  'right bottom': 'right-end',
  start: 'left',
  end: 'right'
}

export function normalizeFloatingPlacement(input?: string): FloatingPlacement {
  if (!input) return 'top'
  return SPACE_PLACEMENT_MAP[input] ?? (input as FloatingPlacement)
}

export function trackFloatingPosition(
  reference: HTMLElement | null,
  floating: HTMLElement | null,
  options: TrackFloatingOptions = {}
): () => void {
  if (!reference || !floating) return () => {}

  const placement = normalizeFloatingPlacement(options.placement)
  const popperOpts: PositioningOptions = {
    placement,
    gutter: options.offset ?? 6,
    shift: options.crossOffset ?? 0,
    strategy: options.strategy ?? 'fixed',
    sameWidth: options.sameWidth ?? false,
    flip: options.flip ?? true,
    slide: options.slide ?? true,
    sizeMiddleware: Boolean(options.sameWidth),
    onComplete(data) {
      const resolved = data.placement
      options.onPlacementChange?.(resolved, getPlacementSide(resolved))
    }
  }

  return getPlacement(reference, floating, popperOpts)
}

export function getFloatingContainerStyle(options: {
  placement?: FloatingPlacement
  strategy?: 'absolute' | 'fixed'
  sameWidth?: boolean
} = {}) {
  return getPlacementStyles({
    placement: options.placement ?? 'top',
    strategy: options.strategy ?? 'fixed',
    sameWidth: options.sameWidth ?? false
  }).floating
}

export { getPlacementSide }

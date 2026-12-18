import {
  autoUpdate,
  computePosition,
  flip,
  limitShift,
  offset,
  shift,
  size,
  type Middleware,
  type Placement,
  type Side,
  type Strategy
} from '@floating-ui/dom'
import { getDirection, type Direction } from './dom.ts'

export type FloatingPlacement = Placement
export type FloatingSide = Side

export interface TrackFloatingOptions {
  placement?: FloatingPlacement
  offset?: number
  crossOffset?: number
  strategy?: Strategy
  sameWidth?: boolean
  flip?: boolean
  slide?: boolean
  onPlacementChange?: (placement: FloatingPlacement, side: FloatingSide) => void
}

export interface FloatingContainerStyle {
  position: Strategy
  isolation: 'isolate'
  minWidth?: string
  width?: string
  top: string
  left: string
  transform: string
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

export function getPlacementSide(placement: FloatingPlacement): FloatingSide {
  return placement.split('-')[0] as FloatingSide
}

export function normalizeFloatingPlacement(input?: string, dir: Direction = 'ltr'): FloatingPlacement {
  if (!input) return 'top'
  if (input === 'start') return dir === 'rtl' ? 'right' : 'left'
  if (input === 'end') return dir === 'rtl' ? 'left' : 'right'
  return SPACE_PLACEMENT_MAP[input] ?? (input as FloatingPlacement)
}

function roundByDpr(floating: HTMLElement, value: number): number {
  const dpr = floating.ownerDocument?.defaultView?.devicePixelRatio || 1
  return Math.round(value * dpr) / dpr
}

export function trackFloatingPosition(
  reference: HTMLElement | null,
  floating: HTMLElement | null,
  options: TrackFloatingOptions = {}
): () => void {
  if (!reference || !floating) return () => {}

  const placement = normalizeFloatingPlacement(options.placement, getDirection(reference))
  const strategy = options.strategy ?? 'fixed'
  const middleware: Middleware[] = [
    offset({
      mainAxis: options.offset ?? 6,
      crossAxis: options.crossOffset ?? 0
    })
  ]

  if (options.flip ?? true) {
    middleware.push(flip({ padding: 8 }))
  }

  if (options.slide ?? true) {
    middleware.push(shift({ padding: 8, limiter: limitShift() }))
  }

  if (options.sameWidth) {
    middleware.push(
      size({
        padding: 8,
        apply({ elements, rects }) {
          elements.floating.style.setProperty('--reference-width', `${Math.round(rects.reference.width)}px`)
        }
      })
    )
  }

  let disposed = false

  const update = () => {
    void computePosition(reference, floating, {
      placement,
      strategy,
      middleware
    }).then((pos) => {
      if (disposed) return
      floating.style.setProperty('--x', `${roundByDpr(floating, pos.x)}px`)
      floating.style.setProperty('--y', `${roundByDpr(floating, pos.y)}px`)
      options.onPlacementChange?.(pos.placement, getPlacementSide(pos.placement))
    })
  }

  const stopAutoUpdate = autoUpdate(reference, floating, update)

  return () => {
    disposed = true
    stopAutoUpdate()
  }
}

export function getFloatingContainerStyle(options: {
  placement?: FloatingPlacement
  strategy?: Strategy
  sameWidth?: boolean
} = {}): FloatingContainerStyle {
  const strategy = options.strategy ?? 'fixed'
  const sameWidth = options.sameWidth ?? false

  return {
    position: strategy,
    isolation: 'isolate',
    minWidth: sameWidth ? undefined : 'max-content',
    width: sameWidth ? 'var(--reference-width)' : undefined,
    top: '0px',
    left: '0px',
    transform: 'translate3d(var(--x, 0), var(--y, -100vh), 0)'
  }
}

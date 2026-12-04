import { useCallback, useSyncExternalStore } from 'react'
import {
  breakpointOrder,
  breakpointPx,
  minWidth,
  type BreakpointKey
} from '@pact-design/tokens/breakpoints'
import { useMediaQuery, type UseMediaQueryOptions } from './useMediaQuery.ts'

export type ActiveBreakpoint = BreakpointKey | 'base'

export interface UseCurrentBreakpointOptions {
  /**
   * Fallback tier returned during SSR or when `window.matchMedia` is unavailable.
   * @default 'base'
   */
  defaultValue?: ActiveBreakpoint
}

/**
 * Pure helper mapping a viewport width in pixels to its active mobile-first breakpoint tier.
 */
export function resolveActiveBreakpoint(widthPx: number): ActiveBreakpoint {
  let active: ActiveBreakpoint = 'base'
  for (const key of breakpointOrder) {
    if (widthPx >= breakpointPx[key]) {
      active = key
    }
  }
  return active
}

/**
 * Returns `true` when the viewport width is at or above the given Pact Design breakpoint.
 * Backed by canonical tokens in `@pact-design/tokens/breakpoints`.
 */
export function useBreakpoint(
  breakpoint: BreakpointKey,
  options?: UseMediaQueryOptions
): boolean {
  return useMediaQuery(minWidth(breakpoint), options)
}

/**
 * Returns the active mobile-first Pact Design breakpoint tier (`'base' | 'sm' | 'md' | 'lg' | 'xl' | '2xl'`).
 * Only re-renders when the viewport crosses a breakpoint boundary.
 */
export function useCurrentBreakpoint(
  options: UseCurrentBreakpointOptions = {}
): ActiveBreakpoint {
  const { defaultValue = 'base' } = options

  const subscribe = useCallback((onStoreChange: () => void) => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return () => {}
    }
    const mqls = breakpointOrder.map((key) => window.matchMedia(minWidth(key)))
    for (const mql of mqls) {
      mql.addEventListener('change', onStoreChange)
    }
    return () => {
      for (const mql of mqls) {
        mql.removeEventListener('change', onStoreChange)
      }
    }
  }, [])

  const getSnapshot = useCallback((): ActiveBreakpoint => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return defaultValue
    }
    let active: ActiveBreakpoint = 'base'
    for (const key of breakpointOrder) {
      if (window.matchMedia(minWidth(key)).matches) {
        active = key
      }
    }
    return active
  }, [defaultValue])

  const getServerSnapshot = useCallback(() => defaultValue, [defaultValue])

  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}

import { useCallback, useSyncExternalStore } from 'react'

export interface UseMediaQueryOptions {
  /**
   * Fallback value returned during SSR or when `window.matchMedia` is unavailable.
   * @default false
   */
  defaultValue?: boolean
}

/**
 * Subscribes to a CSS media query via `window.matchMedia` using `useSyncExternalStore`.
 * SSR-safe: returns `options.defaultValue` (default `false`) on the server.
 */
export function useMediaQuery(
  query: string,
  options: UseMediaQueryOptions = {}
): boolean {
  const { defaultValue = false } = options

  const subscribe = useCallback((onStoreChange: () => void) => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return () => {}
    }
    const mql = window.matchMedia(query)
    mql.addEventListener('change', onStoreChange)
    return () => mql.removeEventListener('change', onStoreChange)
  }, [query])

  const getSnapshot = useCallback(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return defaultValue
    }
    return window.matchMedia(query).matches
  }, [query, defaultValue])

  const getServerSnapshot = useCallback(() => defaultValue, [defaultValue])

  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}

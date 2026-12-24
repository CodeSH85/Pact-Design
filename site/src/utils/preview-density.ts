import { useSyncExternalStore } from 'react'

/**
 * Density applied to the landing page and component previews. The site chrome keeps the default
 * density so the header and navigation do not shift when a reader compares densities.
 */
export type PreviewDensity = 'comfortable' | 'compact'

const STORAGE_KEY = 'pact-preview-density'
const CHANGE_EVENT = 'pact:preview-density-change'

// Fallback when localStorage is unavailable (e.g. blocked storage), so the toggle still works.
let memory: PreviewDensity = 'comfortable'

function read(): PreviewDensity {
  if (typeof window === 'undefined') return 'comfortable'
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved === 'compact' || saved === 'comfortable' ? saved : memory
  } catch {
    return memory
  }
}

function subscribe(onChange: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) onChange()
  }
  window.addEventListener(CHANGE_EVENT, onChange)
  window.addEventListener('storage', onStorage)
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange)
    window.removeEventListener('storage', onStorage)
  }
}

export function setPreviewDensity(density: PreviewDensity): void {
  memory = density
  try {
    localStorage.setItem(STORAGE_KEY, density)
  } catch {
    // Storage unavailable: the in-memory value still applies for this page.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

export function usePreviewDensity(): PreviewDensity {
  return useSyncExternalStore(subscribe, read, () => 'comfortable')
}

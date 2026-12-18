import { useSyncExternalStore } from 'react'

export type PreviewDirection = 'ltr' | 'rtl'

const STORAGE_KEY = 'pact-preview-direction'
const CHANGE_EVENT = 'pact:preview-direction-change'

let memory: PreviewDirection = 'ltr'

function read(): PreviewDirection {
  if (typeof window === 'undefined') return 'ltr'
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved === 'rtl' || saved === 'ltr' ? saved : memory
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

export function setPreviewDirection(direction: PreviewDirection): void {
  memory = direction
  try {
    localStorage.setItem(STORAGE_KEY, direction)
  } catch {
    // Storage unavailable: the in-memory value still applies for this page.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

export function usePreviewDirection(): PreviewDirection {
  return useSyncExternalStore(subscribe, read, () => 'ltr')
}

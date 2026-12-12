import { type SelectionMode } from '../utils/clearable.ts'

export type CollectionSelectionMode = 'none' | SelectionMode

export interface CollectionItemEntry {
  id: string
  textValue: string
  disabled?: boolean
}

export function findFirstEnabledIndex(items: readonly CollectionItemEntry[]): number {
  return items.findIndex((item) => !item.disabled)
}

export function findLastEnabledIndex(items: readonly CollectionItemEntry[]): number {
  for (let i = items.length - 1; i >= 0; i--) {
    if (!items[i].disabled) return i
  }
  return -1
}

export function findNextEnabledIndex(
  items: readonly CollectionItemEntry[],
  currentIndex: number,
  delta: 1 | -1,
  loop = true
): number {
  const count = items.length
  if (count === 0) return -1

  if (currentIndex < 0 || currentIndex >= count) {
    return delta === 1 ? findFirstEnabledIndex(items) : findLastEnabledIndex(items)
  }

  let idx = currentIndex
  for (let step = 0; step < count; step++) {
    idx += delta
    if (loop) {
      idx = (idx + count) % count
    } else if (idx < 0 || idx >= count) {
      return -1
    }
    if (!items[idx].disabled) return idx
  }
  return -1
}

export function findTypeaheadMatch(
  items: readonly CollectionItemEntry[],
  query: string,
  startIndex = -1
): number {
  const normalized = query.trim().toLowerCase()
  if (!normalized || items.length === 0) return -1

  const count = items.length
  const offset = startIndex >= 0 ? (startIndex + 1) % count : 0

  for (let i = 0; i < count; i++) {
    const idx = (offset + i) % count
    const item = items[idx]
    if (item.disabled) continue
    if (item.textValue.toLowerCase().startsWith(normalized)) {
      return idx
    }
  }
  return -1
}

export interface TypeaheadController {
  push: (char: string, items: readonly CollectionItemEntry[], currentIndex: number) => number
  reset: () => void
}

export function createTypeaheadController(timeoutMs = 500): TypeaheadController {
  let buffer = ''
  let timer: ReturnType<typeof setTimeout> | null = null

  const reset = () => {
    buffer = ''
    if (timer !== null) {
      clearTimeout(timer)
      timer = null
    }
  }

  return {
    push(char, items, currentIndex) {
      if (timer !== null) clearTimeout(timer)
      buffer += char
      timer = setTimeout(reset, timeoutMs)

      // When repeating the same single letter, cycle from currentIndex + 1
      const searchStart = buffer.length === 1 ? currentIndex : Math.max(-1, currentIndex - 1)
      let match = findTypeaheadMatch(items, buffer, searchStart)
      if (match === -1 && buffer.length > 1) {
        buffer = char
        match = findTypeaheadMatch(items, buffer, currentIndex)
      }
      return match
    },
    reset
  }
}

export function toggleCollectionSelection(options: {
  current: readonly string[]
  id: string
  selectionMode: CollectionSelectionMode
  disallowEmptySelection?: boolean
}): string[] {
  const { current, id, selectionMode, disallowEmptySelection = false } = options
  if (selectionMode === 'none') return [...current]

  const isSelected = current.includes(id)
  if (selectionMode === 'single') {
    if (isSelected) {
      return disallowEmptySelection ? [...current] : []
    }
    return [id]
  }

  if (isSelected) {
    if (disallowEmptySelection && current.length <= 1) {
      return [...current]
    }
    return current.filter((item) => item !== id)
  }
  return [...current, id]
}

export interface StringFilterOptions {
  locale?: string
  sensitivity?: 'base' | 'accent' | 'case' | 'variant'
}

export interface StringFilter {
  contains: (text: string, query: string) => boolean
  startsWith: (text: string, query: string) => boolean
}

export function createStringFilter(options: StringFilterOptions = {}): StringFilter {
  const sensitivity = options.sensitivity ?? 'base'
  const collator = new Intl.Collator(options.locale, {
    usage: 'search',
    sensitivity
  })

  return {
    contains(text, query) {
      if (query.length === 0) return true
      const qLen = query.length
      if (qLen > text.length) return false
      for (let i = 0; i <= text.length - qLen; i++) {
        if (collator.compare(text.slice(i, i + qLen), query) === 0) {
          return true
        }
      }
      return false
    },
    startsWith(text, query) {
      if (query.length === 0) return true
      if (query.length > text.length) return false
      return collator.compare(text.slice(0, query.length), query) === 0
    }
  }
}

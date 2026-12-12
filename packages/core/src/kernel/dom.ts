export type DataAttrValue = string | number | boolean | undefined
export type Direction = 'ltr' | 'rtl'

export function dataAttrs(
  attrs: Record<string, DataAttrValue>
): Record<string, string | undefined> {
  const result: Record<string, string | undefined> = {}
  for (const [key, value] of Object.entries(attrs)) {
    if (value === undefined || value === false) continue
    const attrName = key.startsWith('data-') ? key : `data-${key}`
    result[attrName] = value === true ? '' : String(value)
  }
  return result
}

export function mergeAriaIds(...ids: Array<string | undefined | null | false>): string | undefined {
  const unique: string[] = []
  const seen = new Set<string>()
  for (const entry of ids) {
    if (!entry) continue
    for (const token of entry.split(/\s+/)) {
      if (!token || seen.has(token)) continue
      seen.add(token)
      unique.push(token)
    }
  }
  return unique.length > 0 ? unique.join(' ') : undefined
}

export function buildPartIds<TParts extends readonly string[]>(
  baseId: string,
  parts: TParts
): Record<TParts[number], string> {
  const record = {} as Record<TParts[number], string>
  for (const part of parts) {
    record[part as TParts[number]] = `${baseId}-${part}`
  }
  return record
}

export function createIdFactory(prefix: string): () => string {
  let counter = 0
  return () => `${prefix}-${++counter}`
}

export function getDirection(element: Element | null | undefined): Direction {
  if (!element) return 'ltr'
  const closestDir = element.closest('[dir]')?.getAttribute('dir')?.toLowerCase()
  if (closestDir === 'rtl' || closestDir === 'ltr') {
    return closestDir
  }
  if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
    const computed = window.getComputedStyle(element).direction
    if (computed === 'rtl') return 'rtl'
  }
  return 'ltr'
}

export function composeHandlers<TEvent extends { defaultPrevented?: boolean }>(
  externalHandler: ((event: TEvent) => void) | undefined,
  internalHandler: ((event: TEvent) => void) | undefined
): (event: TEvent) => void {
  return (event) => {
    externalHandler?.(event)
    if (!event?.defaultPrevented) {
      internalHandler?.(event)
    }
  }
}

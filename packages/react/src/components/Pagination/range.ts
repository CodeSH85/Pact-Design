export type PaginationRangeItem =
  | { type: 'page', value: number }
  | { type: 'ellipsis', key: 'start-ellipsis' | 'end-ellipsis' }

export interface PaginationRangeOptions {
  page: number
  total: number
  siblingCount?: number
  boundaryCount?: number
}

function range(start: number, end: number): number[] {
  const length = end - start + 1
  if (length <= 0) return []
  return Array.from({ length }, (_, index) => start + index)
}

function normalizeTotal(total: number): number {
  if (!Number.isFinite(total)) return 1
  return Math.max(1, Math.floor(total))
}

function normalizeCount(count: number, fallback: number): number {
  if (!Number.isFinite(count)) return fallback
  return Math.max(0, Math.floor(count))
}

export function clampPage(page: number, total: number): number {
  const safeTotal = normalizeTotal(total)
  if (!Number.isFinite(page)) return 1
  return Math.min(Math.max(Math.floor(page), 1), safeTotal)
}

/**
 * Computes a stable, deterministic sequence of page numbers and ellipses
 * for pagination controls without layout jitter across page changes.
 */
export function getPaginationRange({
  page,
  total,
  siblingCount = 1,
  boundaryCount = 1
}: PaginationRangeOptions): PaginationRangeItem[] {
  const totalPages = normalizeTotal(total)
  const currentPage = clampPage(page, totalPages)
  const siblings = normalizeCount(siblingCount, 1)
  const boundaries = normalizeCount(boundaryCount, 1)

  const maxVisibleWithoutEllipsis = boundaries * 2 + siblings * 2 + 3
  if (totalPages <= maxVisibleWithoutEllipsis) {
    return range(1, totalPages).map((value) => ({ type: 'page', value }))
  }

  if (boundaries === 0) {
    const windowSize = siblings * 2 + 1
    const start = Math.min(
      Math.max(currentPage - siblings, 1),
      Math.max(1, totalPages - windowSize + 1)
    )
    const end = Math.min(totalPages, start + windowSize - 1)
    const items: PaginationRangeItem[] = []
    if (start > 1) {
      items.push({ type: 'ellipsis', key: 'start-ellipsis' })
    }
    for (const value of range(start, end)) {
      items.push({ type: 'page', value })
    }
    if (end < totalPages) {
      items.push({ type: 'ellipsis', key: 'end-ellipsis' })
    }
    return items
  }

  const startPages = range(1, Math.min(boundaries, totalPages))
  const endPages = range(Math.max(totalPages - boundaries + 1, boundaries + 1), totalPages)

  const siblingsStart = Math.max(
    Math.min(
      currentPage - siblings,
      totalPages - boundaries - siblings * 2 - 1
    ),
    boundaries + 2
  )

  const siblingsEnd = Math.min(
    Math.max(
      currentPage + siblings,
      boundaries + siblings * 2 + 2
    ),
    endPages.length > 0 ? endPages[0] - 2 : totalPages - 1
  )

  const items: PaginationRangeItem[] = []

  for (const value of startPages) {
    items.push({ type: 'page', value })
  }

  if (siblingsStart > boundaries + 2) {
    items.push({ type: 'ellipsis', key: 'start-ellipsis' })
  } else if (boundaries + 1 < totalPages - boundaries) {
    items.push({ type: 'page', value: boundaries + 1 })
  }

  for (const value of range(siblingsStart, siblingsEnd)) {
    items.push({ type: 'page', value })
  }

  if (siblingsEnd < totalPages - boundaries - 1) {
    items.push({ type: 'ellipsis', key: 'end-ellipsis' })
  } else if (totalPages - boundaries > boundaries) {
    items.push({ type: 'page', value: totalPages - boundaries })
  }

  for (const value of endPages) {
    items.push({ type: 'page', value })
  }

  return items
}

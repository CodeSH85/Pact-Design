import { type Direction } from './dom.ts'

export type Orientation = 'horizontal' | 'vertical' | 'both'

export interface RovingStepOptions {
  currentIndex: number
  count: number
  key: string
  orientation: Orientation
  dir: Direction
  loop: boolean
  isDisabled?: (index: number) => boolean
}

export function getNextRovingIndex(options: RovingStepOptions): number | null {
  const { currentIndex, count, key, orientation, dir, loop, isDisabled } = options
  if (count <= 0) return null

  const allowHorizontal = orientation === 'horizontal' || orientation === 'both'
  const allowVertical = orientation === 'vertical' || orientation === 'both'

  let delta: number
  let targetStart: number | null = null

  if (key === 'Home') {
    targetStart = 0
    delta = 1
  } else if (key === 'End') {
    targetStart = count - 1
    delta = -1
  } else if (allowHorizontal && key === 'ArrowRight') {
    delta = dir === 'rtl' ? -1 : 1
  } else if (allowHorizontal && key === 'ArrowLeft') {
    delta = dir === 'rtl' ? 1 : -1
  } else if (allowVertical && key === 'ArrowDown') {
    delta = 1
  } else if (allowVertical && key === 'ArrowUp') {
    delta = -1
  } else {
    return null
  }

  if (targetStart !== null) {
    for (let step = 0; step < count; step++) {
      const idx = targetStart + step * delta
      if (idx < 0 || idx >= count) break
      if (!isDisabled?.(idx)) return idx
    }
    return null
  }

  let candidate = currentIndex
  for (let step = 0; step < count; step++) {
    candidate += delta
    if (loop) {
      candidate = (candidate + count) % count
    } else if (candidate < 0 || candidate >= count) {
      return null
    }
    if (!isDisabled?.(candidate)) return candidate
  }

  return null
}

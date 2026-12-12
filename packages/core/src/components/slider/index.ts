import { buildPartIds, dataAttrs, type Direction } from '../../kernel/dom.ts'
import { createStore, type CoreStore } from '../../kernel/store.ts'

export type SliderSize = 'sm' | 'md'
export type SliderOrientation = 'horizontal' | 'vertical'

export interface SliderIds {
  labelId: string
  descriptionId: string
}

export function createSliderIds(baseId: string): SliderIds {
  const parts = buildPartIds(baseId, ['label', 'description'] as const)
  return {
    labelId: parts.label,
    descriptionId: parts.description
  }
}

function getStepPrecision(step: number): number {
  const str = String(step)
  const dot = str.indexOf('.')
  return dot === -1 ? 0 : str.length - dot - 1
}

export function clampSliderValue(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min
  return Math.min(Math.max(value, min), max)
}

export function snapSliderValue(value: number, min: number, max: number, step: number): number {
  const clamped = clampSliderValue(value, min, max)
  if (!Number.isFinite(step) || step <= 0) return clamped
  const snapped = Math.round((clamped - min) / step) * step + min
  const precision = Math.max(getStepPrecision(step), getStepPrecision(min))
  const rounded = Number(snapped.toFixed(precision))
  return clampSliderValue(rounded, min, max)
}

export function valueToPercent(value: number, min: number, max: number): number {
  if (max <= min) return 0
  return ((clampSliderValue(value, min, max) - min) / (max - min)) * 100
}

export function percentToValue(percent: number, min: number, max: number, step: number): number {
  const clampedPercent = Math.min(Math.max(percent, 0), 100)
  const raw = min + (clampedPercent / 100) * (max - min)
  return snapSliderValue(raw, min, max, step)
}

export function normalizeSliderValues(
  input: number | readonly number[] | undefined,
  min: number,
  max: number,
  step: number
): number[] {
  if (input === undefined) return [snapSliderValue(min, min, max, step)]
  const arr = Array.isArray(input) ? input : [input]
  if (arr.length === 0) return [snapSliderValue(min, min, max, step)]
  return arr.map((v) => snapSliderValue(v, min, max, step))
}

export function findClosestThumbIndex(values: readonly number[], target: number): number {
  let closestIdx = 0
  let smallestDist = Infinity
  for (let i = 0; i < values.length; i++) {
    const dist = Math.abs(values[i] - target)
    if (dist < smallestDist) {
      smallestDist = dist
      closestIdx = i
    }
  }
  return closestIdx
}

export function updateThumbValue(
  values: readonly number[],
  index: number,
  nextValue: number,
  min: number,
  max: number,
  step: number
): number[] {
  const lowerBound = index > 0 ? values[index - 1] : min
  const upperBound = index < values.length - 1 ? values[index + 1] : max
  const snapped = snapSliderValue(nextValue, min, max, step)
  const bounded = clampSliderValue(snapped, lowerBound, upperBound)
  if (values[index] === bounded) return [...values]
  const next = [...values]
  next[index] = bounded
  return next
}

export function resolveSliderKeyValue(options: {
  current: number
  key: string
  min: number
  max: number
  step: number
  orientation: SliderOrientation
  dir: Direction
}): number | null {
  const { current, key, min, max, step, orientation, dir } = options
  const pageStep = Math.max(step * 10, (max - min) / 10)
  const horizontalSign = orientation === 'horizontal' && dir === 'rtl' ? -1 : 1

  switch (key) {
    case 'ArrowRight':
      return snapSliderValue(current + step * horizontalSign, min, max, step)
    case 'ArrowLeft':
      return snapSliderValue(current - step * horizontalSign, min, max, step)
    case 'ArrowUp':
      return snapSliderValue(current + step, min, max, step)
    case 'ArrowDown':
      return snapSliderValue(current - step, min, max, step)
    case 'PageUp':
      return snapSliderValue(current + pageStep, min, max, step)
    case 'PageDown':
      return snapSliderValue(current - pageStep, min, max, step)
    case 'Home':
      return min
    case 'End':
      return max
    default:
      return null
  }
}

export function computeSliderFillRange(
  values: readonly number[],
  min: number,
  max: number,
  fillOffset?: number
): { startPercent: number; sizePercent: number } {
  if (values.length >= 2) {
    const start = valueToPercent(values[0], min, max)
    const end = valueToPercent(values[values.length - 1], min, max)
    return {
      startPercent: Math.min(start, end),
      sizePercent: Math.abs(end - start)
    }
  }
  const valuePercent = valueToPercent(values[0] ?? min, min, max)
  const originPercent = fillOffset !== undefined ? valueToPercent(fillOffset, min, max) : 0
  return {
    startPercent: Math.min(originPercent, valuePercent),
    sizePercent: Math.abs(valuePercent - originPercent)
  }
}

export interface SliderState {
  values: readonly number[]
  draggingIndex: number | null
}

export interface SliderCore {
  store: CoreStore<SliderState>
  setValues: (values: readonly number[]) => void
  setDraggingIndex: (index: number | null) => void
}

export function createSliderCore(initialValues: readonly number[]): SliderCore {
  const store = createStore<SliderState>({
    values: [...initialValues],
    draggingIndex: null
  })

  return {
    store,
    setValues(values) {
      store.setState({ values: [...values] })
    },
    setDraggingIndex(index) {
      if (store.getState().draggingIndex === index) return
      store.setState({ draggingIndex: index })
    }
  }
}

export function getSliderRootProps(options: {
  size?: SliderSize
  orientation?: SliderOrientation
  disabled?: boolean
} = {}) {
  return {
    'aria-disabled': options.disabled ? ('true' as const) : undefined,
    ...dataAttrs({
      size: options.size ?? 'md',
      orientation: options.orientation ?? 'horizontal'
    })
  }
}

export function getSliderTrackProps(options: {
  orientation?: SliderOrientation
  disabled?: boolean
} = {}) {
  return {
    'aria-disabled': options.disabled ? ('true' as const) : undefined,
    ...dataAttrs({
      orientation: options.orientation ?? 'horizontal'
    })
  }
}

export function getSliderThumbProps(options: {
  orientation?: SliderOrientation
  dragging?: boolean
  disabled?: boolean
} = {}) {
  return {
    'aria-disabled': options.disabled ? ('true' as const) : undefined,
    ...dataAttrs({
      orientation: options.orientation ?? 'horizontal',
      dragging: options.dragging ? true : undefined
    })
  }
}

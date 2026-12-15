import { dataAttrs, type Direction } from '../../kernel/dom.ts'
import { createStore, type CoreStore } from '../../kernel/store.ts'

export type PanelLayer = 'base' | 'layer-1' | 'layer-2'
export type PanelLayerOption = PanelLayer | 'auto'
export type PanelRadius = 'none' | '2xs' | 'xs' | 'sm' | 'md' | 'lg'
export type PanelBorderWidth = 'none' | 'sm' | 'md'
export type PanelPadding = 'none' | 'sm' | 'md'
export type PanelGroupOrientation = 'horizontal' | 'vertical'
export type PanelGroupGap = 'none' | '2xs' | 'xs' | 'sm'

export interface PanelConstraintsInput {
  id: string
  defaultSize?: number
  minSize?: number
  maxSize?: number
  collapsible?: boolean
  collapsedSize?: number
}

export interface PanelConstraints {
  id: string
  defaultSize?: number
  minSize: number
  maxSize: number
  collapsible: boolean
  collapsedSize: number
}

const EPS = 0.001
const PRECISION = 10_000

function roundSize(value: number): number {
  return Math.round(value * PRECISION) / PRECISION
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min
  return Math.min(Math.max(value, min), max)
}

export function resolveNextPanelLayer(parentLayer?: PanelLayer): PanelLayer {
  if (parentLayer === undefined) return 'base'
  if (parentLayer === 'base') return 'layer-1'
  if (parentLayer === 'layer-1') return 'layer-2'
  return 'layer-1'
}

export function resolvePanelLayer(layer: PanelLayerOption | undefined, parentLayer?: PanelLayer): PanelLayer {
  if (layer !== undefined && layer !== 'auto') {
    return layer
  }
  return resolveNextPanelLayer(parentLayer)
}

export function normalizePanelConstraints(input: PanelConstraintsInput): PanelConstraints {
  const minSize = clamp(input.minSize ?? 10, 0, 100)
  const maxSize = clamp(input.maxSize ?? 100, minSize, 100)
  const collapsible = Boolean(input.collapsible)
  const collapsedSize = collapsible ? clamp(input.collapsedSize ?? 0, 0, minSize) : minSize
  const defaultSize = input.defaultSize !== undefined ? clamp(input.defaultSize, collapsedSize, maxSize) : undefined

  return {
    id: input.id,
    defaultSize,
    minSize,
    maxSize,
    collapsible,
    collapsedSize
  }
}

export function isPanelCollapsed(size: number, constraints?: PanelConstraints): boolean {
  if (!constraints || !constraints.collapsible) return false
  return size <= constraints.collapsedSize + EPS
}

function finalizeSizes(raw: number[], constraints: readonly PanelConstraints[]): number[] {
  const sizes = raw.map((v) => roundSize(Math.max(0, v)))
  const sum = roundSize(sizes.reduce((acc, v) => acc + v, 0))
  const residual = roundSize(100 - sum)

  if (Math.abs(residual) > 0 && sizes.length > 0) {
    let targetIdx = 0
    let bestSize = -1
    for (let i = 0; i < sizes.length; i++) {
      const c = constraints[i]
      if (c && isPanelCollapsed(sizes[i], c)) continue
      if (sizes[i] > bestSize) {
        bestSize = sizes[i]
        targetIdx = i
      }
    }
    sizes[targetIdx] = roundSize(Math.max(0, sizes[targetIdx] + residual))
  }

  return sizes
}

export function normalizePanelLayout(
  constraints: readonly PanelConstraints[],
  explicitLayout?: readonly number[]
): number[] {
  const count = constraints.length
  if (count === 0) return []
  if (count === 1) return [100]

  const sizes: Array<number | undefined> = constraints.map((c, index) => {
    const raw = explicitLayout?.[index] ?? c.defaultSize
    if (raw === undefined || !Number.isFinite(raw)) return undefined
    if (c.collapsible && raw <= c.collapsedSize + EPS) return c.collapsedSize
    return clamp(raw, c.minSize, c.maxSize)
  })

  let specifiedTotal = 0
  let unspecifiedCount = 0
  for (const val of sizes) {
    if (val === undefined) {
      unspecifiedCount += 1
    } else {
      specifiedTotal += val
    }
  }

  const remaining = Math.max(0, 100 - specifiedTotal)
  const share = unspecifiedCount > 0 ? remaining / unspecifiedCount : 0

  const resolved = sizes.map((val, index) => {
    const c = constraints[index]
    if (val !== undefined) return val
    return clamp(share, c.minSize, c.maxSize)
  })

  // Rebalance residual so total equals 100 within min/max bounds
  for (let pass = 0; pass < 4; pass++) {
    const total = resolved.reduce((acc, v) => acc + v, 0)
    const diff = 100 - total
    if (Math.abs(diff) <= EPS) break

    const capacities = resolved.map((v, i) => {
      const c = constraints[i]
      if (isPanelCollapsed(v, c)) return 0
      return diff > 0 ? Math.max(0, c.maxSize - v) : Math.max(0, v - c.minSize)
    })
    const totalCapacity = capacities.reduce((acc, cap) => acc + cap, 0)
    if (totalCapacity <= EPS) break

    const factor = Math.min(1, Math.abs(diff) / totalCapacity)
    for (let i = 0; i < count; i++) {
      if (capacities[i] <= 0) continue
      const change = capacities[i] * factor
      resolved[i] = diff > 0 ? resolved[i] + change : resolved[i] - change
    }
  }

  return finalizeSizes(resolved, constraints)
}

function allocateDelta(
  sizes: number[],
  constraints: readonly PanelConstraints[],
  growIndices: readonly number[],
  shrinkIndices: readonly number[],
  requestedAmount: number
): number {
  if (requestedAmount <= EPS) return 0

  let maxGrow = 0
  for (const idx of growIndices) {
    const c = constraints[idx]
    if (isPanelCollapsed(sizes[idx], c)) continue
    maxGrow += Math.max(0, c.maxSize - sizes[idx])
  }

  let maxShrink = 0
  for (const idx of shrinkIndices) {
    const c = constraints[idx]
    if (isPanelCollapsed(sizes[idx], c)) continue
    maxShrink += Math.max(0, sizes[idx] - c.minSize)
  }

  const applied = Math.min(requestedAmount, maxGrow, maxShrink)
  if (applied <= EPS) return 0

  let remainingGrow = applied
  for (const idx of growIndices) {
    if (remainingGrow <= EPS) break
    const c = constraints[idx]
    if (isPanelCollapsed(sizes[idx], c)) continue
    const capacity = Math.max(0, c.maxSize - sizes[idx])
    const delta = Math.min(remainingGrow, capacity)
    sizes[idx] += delta
    remainingGrow -= delta
  }

  let remainingShrink = applied
  for (const idx of shrinkIndices) {
    if (remainingShrink <= EPS) break
    const c = constraints[idx]
    if (isPanelCollapsed(sizes[idx], c)) continue
    const capacity = Math.max(0, sizes[idx] - c.minSize)
    const delta = Math.min(remainingShrink, capacity)
    sizes[idx] -= delta
    remainingShrink -= delta
  }

  return applied
}

function buildDirectionalIndices(count: number, handleIndex: number, growLeading: boolean): {
  growIndices: number[]
  shrinkIndices: number[]
} {
  const leading: number[] = []
  for (let i = handleIndex; i >= 0; i--) leading.push(i)
  const trailing: number[] = []
  for (let i = handleIndex + 1; i < count; i++) trailing.push(i)

  return growLeading
    ? { growIndices: leading, shrinkIndices: trailing }
    : { growIndices: trailing, shrinkIndices: leading }
}

export function resizePanelLayout(
  currentSizes: readonly number[],
  handleIndex: number,
  deltaPercent: number,
  constraints: readonly PanelConstraints[]
): number[] {
  const count = currentSizes.length
  if (count < 2 || constraints.length !== count || handleIndex < 0 || handleIndex >= count - 1) {
    return [...currentSizes]
  }
  if (!Number.isFinite(deltaPercent) || Math.abs(deltaPercent) <= EPS) return [...currentSizes]

  const sizes = [...currentSizes]
  const growLeading = deltaPercent > 0
  const primaryGrowIdx = growLeading ? handleIndex : handleIndex + 1
  const primaryShrinkIdx = growLeading ? handleIndex + 1 : handleIndex
  const { growIndices, shrinkIndices } = buildDirectionalIndices(count, handleIndex, growLeading)

  let remaining = Math.abs(deltaPercent)

  // 1. Expand primary collapsed panel when dragged past collapse threshold
  const growConstraints = constraints[primaryGrowIdx]
  if (isPanelCollapsed(sizes[primaryGrowIdx], growConstraints)) {
    const expandNeeded = growConstraints.minSize - sizes[primaryGrowIdx]
    const threshold = expandNeeded * 0.5
    if (remaining >= threshold) {
      let availableOpposite = 0
      for (const idx of shrinkIndices) {
        const c = constraints[idx]
        if (isPanelCollapsed(sizes[idx], c)) continue
        availableOpposite += Math.max(0, sizes[idx] - c.minSize)
      }
      if (availableOpposite >= expandNeeded - EPS) {
        sizes[primaryGrowIdx] = growConstraints.minSize
        let toTake = expandNeeded
        for (const idx of shrinkIndices) {
          if (toTake <= EPS) break
          const c = constraints[idx]
          if (isPanelCollapsed(sizes[idx], c)) continue
          const take = Math.min(toTake, Math.max(0, sizes[idx] - c.minSize))
          sizes[idx] -= take
          toTake -= take
        }
        remaining = Math.max(0, remaining - expandNeeded)
      }
    } else {
      return finalizeSizes(sizes, constraints)
    }
  }

  // 2. Cascading proportional resize across non-collapsed siblings
  const applied = allocateDelta(sizes, constraints, growIndices, shrinkIndices, remaining)
  const leftover = Math.max(0, remaining - applied)

  // 3. Snap-collapse primary shrinking panel when dragged past halfway below minSize
  const shrinkConstraints = constraints[primaryShrinkIdx]
  if (
    leftover > EPS &&
    shrinkConstraints.collapsible &&
    !isPanelCollapsed(sizes[primaryShrinkIdx], shrinkConstraints) &&
    sizes[primaryShrinkIdx] <= shrinkConstraints.minSize + EPS
  ) {
    const collapseSpan = shrinkConstraints.minSize - shrinkConstraints.collapsedSize
    const threshold = collapseSpan * 0.5
    if (leftover >= threshold) {
      let availableGrow = 0
      for (const idx of growIndices) {
        const c = constraints[idx]
        if (isPanelCollapsed(sizes[idx], c)) continue
        availableGrow += Math.max(0, c.maxSize - sizes[idx])
      }
      if (availableGrow >= collapseSpan - EPS) {
        sizes[primaryShrinkIdx] = shrinkConstraints.collapsedSize
        let toGive = collapseSpan
        for (const idx of growIndices) {
          if (toGive <= EPS) break
          const c = constraints[idx]
          if (isPanelCollapsed(sizes[idx], c)) continue
          const give = Math.min(toGive, Math.max(0, c.maxSize - sizes[idx]))
          sizes[idx] += give
          toGive -= give
        }
      }
    }
  }

  return finalizeSizes(sizes, constraints)
}

export function resetPanelPairLayout(
  currentSizes: readonly number[],
  handleIndex: number,
  constraints: readonly PanelConstraints[],
  defaultSizes: readonly number[]
): number[] {
  const count = currentSizes.length
  if (count < 2 || constraints.length !== count || handleIndex < 0 || handleIndex >= count - 1) {
    return [...currentSizes]
  }

  const a = handleIndex
  const b = handleIndex + 1
  const pairTotal = currentSizes[a] + currentSizes[b]
  const defaultPairTotal = (defaultSizes[a] ?? 50) + (defaultSizes[b] ?? 50)
  const ratioA = defaultPairTotal > EPS ? (defaultSizes[a] ?? 50) / defaultPairTotal : 0.5

  let nextA = clamp(pairTotal * ratioA, constraints[a].minSize, constraints[a].maxSize)
  let nextB = pairTotal - nextA
  if (nextB < constraints[b].minSize) {
    nextB = constraints[b].minSize
    nextA = clamp(pairTotal - nextB, constraints[a].minSize, constraints[a].maxSize)
  } else if (nextB > constraints[b].maxSize) {
    nextB = constraints[b].maxSize
    nextA = clamp(pairTotal - nextB, constraints[a].minSize, constraints[a].maxSize)
  }

  const next = [...currentSizes]
  next[a] = nextA
  next[b] = nextB
  return finalizeSizes(next, constraints)
}

export function togglePanelCollapse(
  currentSizes: readonly number[],
  panelIndex: number,
  constraints: readonly PanelConstraints[],
  lastExpandedSizes: Readonly<Record<string, number>>
): { sizes: number[]; lastExpandedSizes: Record<string, number> } {
  const count = currentSizes.length
  if (panelIndex < 0 || panelIndex >= count || count < 2 || constraints.length !== count) {
    return { sizes: [...currentSizes], lastExpandedSizes: { ...lastExpandedSizes } }
  }

  const target = constraints[panelIndex]
  if (!target.collapsible) {
    return { sizes: [...currentSizes], lastExpandedSizes: { ...lastExpandedSizes } }
  }

  const sizes = [...currentSizes]
  const nextExpanded = { ...lastExpandedSizes }
  const neighborOrder: number[] = []
  if (panelIndex + 1 < count) {
    for (let i = panelIndex + 1; i < count; i++) neighborOrder.push(i)
    for (let i = panelIndex - 1; i >= 0; i--) neighborOrder.push(i)
  } else {
    for (let i = panelIndex - 1; i >= 0; i--) neighborOrder.push(i)
  }

  if (isPanelCollapsed(sizes[panelIndex], target)) {
    const desired = clamp(
      nextExpanded[target.id] ?? target.defaultSize ?? target.minSize,
      target.minSize,
      target.maxSize
    )
    const needed = Math.max(0, desired - sizes[panelIndex])
    let taken = 0
    for (const idx of neighborOrder) {
      if (taken >= needed - EPS) break
      const c = constraints[idx]
      if (isPanelCollapsed(sizes[idx], c)) continue
      const canTake = Math.max(0, sizes[idx] - c.minSize)
      const delta = Math.min(needed - taken, canTake)
      sizes[idx] -= delta
      taken += delta
    }
    if (taken >= target.minSize - sizes[panelIndex] - EPS) {
      sizes[panelIndex] += taken
    } else {
      return { sizes: [...currentSizes], lastExpandedSizes: nextExpanded }
    }
  } else {
    nextExpanded[target.id] = sizes[panelIndex]
    const freed = Math.max(0, sizes[panelIndex] - target.collapsedSize)
    let given = 0
    for (const idx of neighborOrder) {
      if (given >= freed - EPS) break
      const c = constraints[idx]
      if (isPanelCollapsed(sizes[idx], c)) continue
      const canGive = Math.max(0, c.maxSize - sizes[idx])
      const delta = Math.min(freed - given, canGive)
      sizes[idx] += delta
      given += delta
    }
    sizes[panelIndex] -= given
  }

  return {
    sizes: finalizeSizes(sizes, constraints),
    lastExpandedSizes: nextExpanded
  }
}

export type PanelHandleKeyAction =
  | { type: 'delta'; delta: number }
  | { type: 'min' }
  | { type: 'max' }
  | { type: 'toggle-collapse' }

export function resolvePanelHandleKeyAction(options: {
  key: string
  orientation: PanelGroupOrientation
  dir: Direction
  step?: number
  shiftKey?: boolean
}): PanelHandleKeyAction | null {
  const { key, orientation, dir, shiftKey = false } = options
  const baseStep = options.step ?? 5
  const step = shiftKey ? baseStep * 2 : baseStep

  if (key === 'Home') return { type: 'min' }
  if (key === 'End') return { type: 'max' }
  if (key === 'Enter') return { type: 'toggle-collapse' }

  if (orientation === 'horizontal') {
    const dirSign = dir === 'rtl' ? -1 : 1
    if (key === 'ArrowRight') return { type: 'delta', delta: step * dirSign }
    if (key === 'ArrowLeft') return { type: 'delta', delta: -step * dirSign }
    return null
  }

  if (key === 'ArrowDown') return { type: 'delta', delta: step }
  if (key === 'ArrowUp') return { type: 'delta', delta: -step }
  return null
}

function areSizesEqual(a: readonly number[], b: readonly number[]): boolean {
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) {
    if (Math.abs(a[i] - b[i]) > EPS) return false
  }
  return true
}

export interface PanelGroupState {
  sizes: readonly number[]
  draggingHandleIndex: number | null
  lastExpandedSizes: Readonly<Record<string, number>>
}

export interface PanelGroupCore {
  store: CoreStore<PanelGroupState>
  setSizes: (sizes: readonly number[]) => void
  setDraggingHandleIndex: (index: number | null) => void
  syncLayout: (constraints: readonly PanelConstraints[], explicitLayout?: readonly number[]) => number[]
  resize: (handleIndex: number, deltaPercent: number, constraints: readonly PanelConstraints[]) => number[]
  resetPair: (handleIndex: number, constraints: readonly PanelConstraints[], defaultSizes: readonly number[]) => number[]
  toggleCollapse: (panelIndex: number, constraints: readonly PanelConstraints[]) => number[]
}

export function createPanelGroupCore(initialSizes: readonly number[] = []): PanelGroupCore {
  const store = createStore<PanelGroupState>({
    sizes: [...initialSizes],
    draggingHandleIndex: null,
    lastExpandedSizes: {}
  })

  return {
    store,
    setSizes(sizes) {
      if (areSizesEqual(store.getState().sizes, sizes)) return
      store.setState({ sizes: [...sizes] })
    },
    setDraggingHandleIndex(index) {
      if (store.getState().draggingHandleIndex === index) return
      store.setState({ draggingHandleIndex: index })
    },
    syncLayout(constraints, explicitLayout) {
      const next = normalizePanelLayout(constraints, explicitLayout)
      if (!areSizesEqual(store.getState().sizes, next)) {
        store.setState({ sizes: next })
      }
      return next
    },
    resize(handleIndex, deltaPercent, constraints) {
      const current = store.getState().sizes
      const next = resizePanelLayout(current, handleIndex, deltaPercent, constraints)
      if (!areSizesEqual(current, next)) {
        store.setState({ sizes: next })
      }
      return next
    },
    resetPair(handleIndex, constraints, defaultSizes) {
      const current = store.getState().sizes
      const next = resetPanelPairLayout(current, handleIndex, constraints, defaultSizes)
      if (!areSizesEqual(current, next)) {
        store.setState({ sizes: next })
      }
      return next
    },
    toggleCollapse(panelIndex, constraints) {
      const state = store.getState()
      const result = togglePanelCollapse(state.sizes, panelIndex, constraints, state.lastExpandedSizes)
      if (!areSizesEqual(state.sizes, result.sizes)) {
        store.setState({
          sizes: result.sizes,
          lastExpandedSizes: result.lastExpandedSizes
        })
      }
      return result.sizes
    }
  }
}

export function resolvePanelCollapsedAttr(collapsed: boolean, collapsedSize: number): string | undefined {
  if (!collapsed) return undefined
  return collapsedSize <= EPS ? 'hidden' : 'true'
}

export function getPanelProps(options: {
  layer?: PanelLayer
  radius?: PanelRadius
  borderWidth?: PanelBorderWidth
  padding?: PanelPadding
  collapsed?: boolean
  collapsedSize?: number
  hasAccessibleName?: boolean
} = {}) {
  return {
    role: options.hasAccessibleName ? ('region' as const) : undefined,
    ...dataAttrs({
      layer: options.layer ?? 'base',
      radius: options.radius ?? 'sm',
      'border-width': options.borderWidth ?? 'sm',
      padding: options.padding && options.padding !== 'none' ? options.padding : undefined,
      collapsed: resolvePanelCollapsedAttr(Boolean(options.collapsed), options.collapsedSize ?? 0)
    })
  }
}

export function getPanelHeaderProps(options: { divided?: boolean } = {}) {
  const divided = options.divided ?? true
  return dataAttrs({
    divided: divided ? true : 'false'
  })
}

export function getPanelBodyProps(options: { padding?: PanelPadding } = {}) {
  return dataAttrs({
    padding: options.padding && options.padding !== 'none' ? options.padding : undefined
  })
}

export function getPanelFooterProps(options: { divided?: boolean } = {}) {
  const divided = options.divided ?? true
  return dataAttrs({
    divided: divided ? true : 'false'
  })
}

export function getPanelGroupProps(options: {
  orientation?: PanelGroupOrientation
  gap?: PanelGroupGap
  collapsed?: boolean
  collapsedSize?: number
} = {}) {
  return dataAttrs({
    orientation: options.orientation ?? 'horizontal',
    gap: options.gap ?? 'xs',
    collapsed: resolvePanelCollapsedAttr(Boolean(options.collapsed), options.collapsedSize ?? 0)
  })
}

export function getPanelResizeHandleProps(options: {
  groupOrientation?: PanelGroupOrientation
  valueNow?: number
  valueMin?: number
  valueMax?: number
  controlsId?: string
  disabled?: boolean
  resizing?: boolean
} = {}) {
  const groupOrientation = options.groupOrientation ?? 'horizontal'
  const disabled = Boolean(options.disabled)

  return {
    role: 'separator' as const,
    tabIndex: disabled ? undefined : 0,
    'aria-orientation': groupOrientation === 'horizontal' ? ('vertical' as const) : ('horizontal' as const),
    'aria-valuenow': options.valueNow !== undefined ? Math.round(options.valueNow) : undefined,
    'aria-valuemin': options.valueMin !== undefined ? Math.round(options.valueMin) : undefined,
    'aria-valuemax': options.valueMax !== undefined ? Math.round(options.valueMax) : undefined,
    'aria-controls': options.controlsId,
    'aria-disabled': disabled ? ('true' as const) : undefined,
    ...dataAttrs({
      resizing: options.resizing ? true : undefined
    })
  }
}

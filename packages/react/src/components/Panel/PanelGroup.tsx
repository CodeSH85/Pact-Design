import {
  Children,
  Fragment,
  forwardRef,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  type HTMLAttributes,
  type ReactNode
} from 'react'
import { clsx } from 'clsx'
import {
  createPanelGroupCore,
  getPanelGroupProps,
  isPanelCollapsed,
  normalizePanelConstraints,
  normalizePanelLayout,
  resetPanelPairLayout,
  resizePanelLayout,
  togglePanelCollapse,
  type PanelConstraints,
  type PanelConstraintsInput,
  type PanelGroupCore,
  type PanelGroupGap,
  type PanelGroupOrientation
} from '@pact-design/core/panel'
import { useCoreStore } from '../../internal/index.ts'
import {
  PANEL_HANDLE_MARKER,
  PANEL_PANE_MARKER,
  PanelGroupContext,
  PanelHandleSlotContext,
  PanelPaneSlotContext,
  type PanelGroupContextValue
} from './PanelContext.ts'

export type { PanelGroupGap, PanelGroupOrientation }

export interface PanelGroupProps extends HTMLAttributes<HTMLDivElement> {
  orientation?: PanelGroupOrientation
  gap?: PanelGroupGap
  layout?: readonly number[]
  defaultLayout?: readonly number[]
  onLayoutChange?: (sizes: number[]) => void
  keyboardResizeBy?: number
  // Sizing constraints when nested directly inside a parent PanelGroup
  defaultSize?: number
  minSize?: number
  maxSize?: number
  collapsible?: boolean
  collapsedSize?: number
  onResize?: (size: number) => void
  onCollapseChange?: (collapsed: boolean) => void
  children?: ReactNode
}

interface AnalyzedChildren {
  constraints: PanelConstraints[]
  paneIds: string[]
  handleCount: number
  wrappedChildren: ReactNode[]
}

function flattenChildren(children: ReactNode): ReactNode[] {
  const result: ReactNode[] = []
  Children.forEach(children, (child) => {
    if (isValidElement(child) && child.type === Fragment) {
      result.push(...flattenChildren((child.props as { children?: ReactNode }).children))
    } else if (child !== null && child !== undefined && typeof child !== 'boolean') {
      result.push(child)
    }
  })
  return result
}

function analyzeGroupChildren(children: ReactNode, groupId: string): AnalyzedChildren {
  const flat = flattenChildren(children)
  const constraints: PanelConstraints[] = []
  const paneIds: string[] = []
  const wrappedChildren: ReactNode[] = []
  let handleCount = 0

  for (let i = 0; i < flat.length; i++) {
    const child = flat[i]
    if (!isValidElement(child)) {
      wrappedChildren.push(child)
      continue
    }

    const typeObj = child.type as unknown as Record<symbol, boolean> | undefined
    if (typeObj?.[PANEL_PANE_MARKER]) {
      const props = child.props as PanelConstraintsInput
      const paneIndex = constraints.length
      const paneId = props.id ?? `${groupId}-pane-${paneIndex}`
      constraints.push(
        normalizePanelConstraints({
          id: paneId,
          defaultSize: props.defaultSize,
          minSize: props.minSize,
          maxSize: props.maxSize,
          collapsible: props.collapsible,
          collapsedSize: props.collapsedSize
        })
      )
      paneIds.push(paneId)
      wrappedChildren.push(
        <PanelPaneSlotContext.Provider
          key={child.key ?? `pane-slot-${paneIndex}`}
          value={{ index: paneIndex, id: paneId }}
        >
          {child}
        </PanelPaneSlotContext.Provider>
      )
      continue
    }

    if (typeObj?.[PANEL_HANDLE_MARKER]) {
      const handleIndex = Math.max(0, constraints.length - 1)
      handleCount += 1
      wrappedChildren.push(
        <PanelHandleSlotContext.Provider
          key={child.key ?? `handle-slot-${handleIndex}-${i}`}
          value={{ handleIndex }}
        >
          {child}
        </PanelHandleSlotContext.Provider>
      )
      continue
    }

    wrappedChildren.push(child)
  }

  return { constraints, paneIds, handleCount, wrappedChildren }
}

export const PanelGroup = forwardRef<HTMLDivElement, PanelGroupProps>(function PanelGroup(
  {
    id,
    orientation = 'horizontal',
    gap = 'xs',
    layout,
    defaultLayout,
    onLayoutChange,
    keyboardResizeBy = 5,
    defaultSize: _defaultSize,
    minSize: _minSize,
    maxSize: _maxSize,
    collapsible: _collapsible,
    collapsedSize: _collapsedSize,
    onResize,
    onCollapseChange,
    className,
    style,
    children,
    ...props
  },
  forwardedRef
) {
  const generatedId = useId()
  const parentGroupCtx = useContext(PanelGroupContext)
  const parentPaneSlot = useContext(PanelPaneSlotContext)
  const containerRef = useRef<HTMLDivElement | null>(null)

  const isNestedInGroup = Boolean(parentGroupCtx && parentPaneSlot !== null)
  const resolvedId = id ?? parentPaneSlot?.id ?? generatedId

  const analyzed = analyzeGroupChildren(children, resolvedId)
  const { constraints, paneIds, handleCount, wrappedChildren } = analyzed

  const constraintsSignature = constraints
    .map((c) => `${c.id}:${c.defaultSize ?? ''}:${c.minSize}:${c.maxSize}:${c.collapsible ? 1 : 0}:${c.collapsedSize}`)
    .join('|')

  const defaultSizes = useMemo(
    () => normalizePanelLayout(constraints, defaultLayout),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [constraintsSignature, defaultLayout]
  )

  const coreRef = useRef<PanelGroupCore | null>(null)
  if (!coreRef.current) {
    coreRef.current = createPanelGroupCore(
      normalizePanelLayout(constraints, layout ?? defaultLayout)
    )
  }
  const coreState = useCoreStore(coreRef.current.store)

  const isControlled = layout !== undefined
  const activeSizes = useMemo(() => {
    if (isControlled) {
      return normalizePanelLayout(constraints, layout)
    }
    if (coreState.sizes.length === constraints.length) {
      return coreState.sizes
    }
    return normalizePanelLayout(constraints, defaultLayout)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isControlled, layout, coreState.sizes, constraintsSignature, defaultLayout])

  useEffect(() => {
    if (!isControlled && coreState.sizes.length !== constraints.length) {
      coreRef.current?.syncLayout(constraints, defaultLayout)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isControlled, constraintsSignature, coreState.sizes.length])

  const constraintsRef = useRef(constraints)
  constraintsRef.current = constraints
  const defaultSizesRef = useRef(defaultSizes)
  defaultSizesRef.current = defaultSizes
  const activeSizesRef = useRef(activeSizes)
  activeSizesRef.current = activeSizes
  const onLayoutChangeRef = useRef(onLayoutChange)
  onLayoutChangeRef.current = onLayoutChange

  const applySizes = useCallback(
    (nextSizes: number[]) => {
      if (!isControlled) {
        coreRef.current?.setSizes(nextSizes)
      }
      onLayoutChangeRef.current?.(nextSizes)
    },
    [isControlled]
  )

  const applyResize = useCallback(
    (handleIndex: number, deltaPercent: number, baseSizes?: readonly number[]) => {
      const source = baseSizes ?? activeSizesRef.current
      if (source.length !== constraintsRef.current.length) return
      const nextSizes = resizePanelLayout(source, handleIndex, deltaPercent, constraintsRef.current)
      applySizes(nextSizes)
    },
    [applySizes]
  )

  const applyResetPair = useCallback(
    (handleIndex: number) => {
      if (isControlled) {
        const nextSizes = resetPanelPairLayout(
          activeSizesRef.current,
          handleIndex,
          constraintsRef.current,
          defaultSizesRef.current
        )
        onLayoutChangeRef.current?.(nextSizes)
        return
      }
      const nextSizes = coreRef.current!.resetPair(
        handleIndex,
        constraintsRef.current,
        defaultSizesRef.current
      )
      onLayoutChangeRef.current?.(nextSizes)
    },
    [isControlled]
  )

  const applyToggleCollapse = useCallback(
    (panelIndex: number) => {
      if (isControlled) {
        const state = coreRef.current!.store.getState()
        const result = togglePanelCollapse(
          activeSizesRef.current,
          panelIndex,
          constraintsRef.current,
          state.lastExpandedSizes
        )
        coreRef.current!.store.setState({ lastExpandedSizes: result.lastExpandedSizes })
        onLayoutChangeRef.current?.(result.sizes)
        return
      }
      const nextSizes = coreRef.current!.toggleCollapse(panelIndex, constraintsRef.current)
      onLayoutChangeRef.current?.(nextSizes)
    },
    [isControlled]
  )

  const setDraggingHandleIndex = useCallback((index: number | null) => {
    coreRef.current?.setDraggingHandleIndex(index)
  }, [])

  // Nested pane state when this PanelGroup sits directly inside a parent PanelGroup
  const nestedSize = isNestedInGroup ? parentGroupCtx!.sizes[parentPaneSlot!.index] : undefined
  const nestedConstraints = isNestedInGroup ? parentGroupCtx!.constraints[parentPaneSlot!.index] : undefined
  const nestedCollapsed = nestedSize !== undefined && nestedConstraints
    ? isPanelCollapsed(nestedSize, nestedConstraints)
    : false
  const nestedCollapsedSize = nestedConstraints?.collapsedSize ?? 0

  const prevNestedSizeRef = useRef<number | undefined>(nestedSize)
  const prevNestedCollapsedRef = useRef<boolean>(nestedCollapsed)

  useEffect(() => {
    if (nestedSize !== undefined && prevNestedSizeRef.current !== nestedSize) {
      prevNestedSizeRef.current = nestedSize
      onResize?.(nestedSize)
    }
  }, [nestedSize, onResize])

  useEffect(() => {
    if (prevNestedCollapsedRef.current !== nestedCollapsed) {
      prevNestedCollapsedRef.current = nestedCollapsed
      onCollapseChange?.(nestedCollapsed)
    }
  }, [nestedCollapsed, onCollapseChange])

  const setCombinedRef = useCallback(
    (node: HTMLDivElement | null) => {
      containerRef.current = node
      if (typeof forwardedRef === 'function') {
        forwardedRef(node)
      } else if (forwardedRef) {
        forwardedRef.current = node
      }
    },
    [forwardedRef]
  )

  const groupContextValue: PanelGroupContextValue = useMemo(
    () => ({
      core: coreRef.current!,
      orientation,
      sizes: activeSizes,
      defaultSizes,
      constraints,
      paneIds,
      handleCount,
      keyboardResizeBy,
      containerRef,
      applySizes,
      applyResize,
      applyResetPair,
      applyToggleCollapse,
      setDraggingHandleIndex,
      draggingHandleIndex: coreState.draggingHandleIndex
    }),
    [
      orientation,
      activeSizes,
      defaultSizes,
      constraints,
      paneIds,
      handleCount,
      keyboardResizeBy,
      applySizes,
      applyResize,
      applyResetPair,
      applyToggleCollapse,
      setDraggingHandleIndex,
      coreState.draggingHandleIndex
    ]
  )

  const groupProps = getPanelGroupProps({
    orientation,
    gap,
    collapsed: nestedCollapsed,
    collapsedSize: nestedCollapsedSize
  })

  const mergedStyle = nestedSize !== undefined
    ? { flex: `${nestedSize} 1 0px`, ...style }
    : style

  return (
    <PanelGroupContext.Provider value={groupContextValue}>
      <PanelPaneSlotContext.Provider value={null}>
        <div
          ref={setCombinedRef}
          id={id ?? parentPaneSlot?.id}
          {...groupProps}
          style={mergedStyle}
          className={clsx('pd-reset', 'pd-panel-group', className)}
          {...props}
        >
          {wrappedChildren}
        </div>
      </PanelPaneSlotContext.Provider>
    </PanelGroupContext.Provider>
  )
})
;(PanelGroup as unknown as Record<symbol, boolean>)[PANEL_PANE_MARKER] = true

export default PanelGroup

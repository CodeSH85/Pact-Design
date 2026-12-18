import {
  forwardRef,
  useContext,
  useEffect,
  useRef,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent
} from 'react'
import { clsx } from 'clsx'
import {
  getPanelResizeHandleProps,
  resolvePanelHandleKeyAction
} from '@pact-design/core/panel'
import {
  PANEL_HANDLE_MARKER,
  PanelGroupContext,
  PanelHandleSlotContext
} from './PanelContext.ts'
import { usePactConfig } from '../../provider/index.ts'

export interface PanelResizeHandleProps extends HTMLAttributes<HTMLDivElement> {
  disabled?: boolean
  onDraggingChange?: (dragging: boolean) => void
}

interface ActiveDragState {
  pointerId: number
  startCoord: number
  totalPanePixels: number
  dirSign: 1 | -1
  startSizes: number[]
  paneIdsSignature: string
}

export const PanelResizeHandle = forwardRef<HTMLDivElement, PanelResizeHandleProps>(
  function PanelResizeHandle(
    {
      disabled = false,
      onDraggingChange,
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel,
      onLostPointerCapture,
      onKeyDown,
      onDoubleClick,
      className,
      ...props
    },
    ref
  ) {
    const groupCtx = useContext(PanelGroupContext)
    const handleSlot = useContext(PanelHandleSlotContext)

    const dragRef = useRef<ActiveDragState | null>(null)
    const rafRef = useRef<number | null>(null)
    const pendingDeltaRef = useRef<number | null>(null)
    const paneIdsSignature = groupCtx?.paneIds.join('|') ?? ''
    const paneIdsSignatureRef = useRef(paneIdsSignature)
    paneIdsSignatureRef.current = paneIdsSignature
    const groupCtxRef = useRef(groupCtx)
    groupCtxRef.current = groupCtx

    useEffect(() => {
      return () => {
        if (rafRef.current !== null) {
          cancelAnimationFrame(rafRef.current)
          rafRef.current = null
        }
        pendingDeltaRef.current = null
        if (dragRef.current) {
          dragRef.current = null
          groupCtxRef.current?.setDraggingHandleIndex(null)
        }
      }
    }, [])

    const handleIndex = handleSlot?.handleIndex ?? 0
    const orientation = groupCtx?.orientation ?? 'horizontal'
    const leadingConstraints = groupCtx?.constraints[handleIndex]
    const trailingConstraints = groupCtx?.constraints[handleIndex + 1]
    const leadingSize = groupCtx?.sizes[handleIndex]
    const controlsId = groupCtx?.paneIds[handleIndex]
    const isResizing = groupCtx?.draggingHandleIndex === handleIndex

    const endDrag = (element?: HTMLDivElement) => {
      if (!dragRef.current) return
      const active = dragRef.current
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
      if (
        pendingDeltaRef.current !== null &&
        groupCtx &&
        paneIdsSignatureRef.current === active.paneIdsSignature
      ) {
        groupCtx.applyResize(handleIndex, pendingDeltaRef.current, active.startSizes)
      }
      pendingDeltaRef.current = null
      if (element && element.hasPointerCapture?.(active.pointerId)) {
        element.releasePointerCapture(active.pointerId)
      }
      dragRef.current = null
      groupCtx?.setDraggingHandleIndex(null)
      onDraggingChange?.(false)
    }

    const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
      onPointerDown?.(event)
      if (disabled || !groupCtx || event.defaultPrevented) return
      if (event.button !== 0) return

      const containerEl = groupCtx.containerRef.current
      if (!containerEl) return

      event.preventDefault()
      event.currentTarget.setPointerCapture?.(event.pointerId)

      const containerRect = containerEl.getBoundingClientRect()
      const handleRect = event.currentTarget.getBoundingClientRect()
      const containerSpan = orientation === 'horizontal' ? containerRect.width : containerRect.height
      const handleSpan = orientation === 'horizontal' ? handleRect.width : handleRect.height
      const totalPanePixels = Math.max(1, containerSpan - handleSpan * groupCtx.handleCount)
      const isRtl = orientation === 'horizontal' && getComputedStyle(containerEl).direction === 'rtl'

      dragRef.current = {
        pointerId: event.pointerId,
        startCoord: orientation === 'horizontal' ? event.clientX : event.clientY,
        totalPanePixels,
        dirSign: isRtl ? -1 : 1,
        startSizes: [...groupCtx.sizes],
        paneIdsSignature: groupCtx.paneIds.join('|')
      }
      pendingDeltaRef.current = null
      groupCtx.setDraggingHandleIndex(handleIndex)
      onDraggingChange?.(true)
    }

    const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
      onPointerMove?.(event)
      const active = dragRef.current
      if (!active || !groupCtx || active.pointerId !== event.pointerId) return

      if (paneIdsSignatureRef.current !== active.paneIdsSignature) {
        endDrag(event.currentTarget)
        return
      }

      const currentCoord = orientation === 'horizontal' ? event.clientX : event.clientY
      const deltaPercent = ((currentCoord - active.startCoord) * active.dirSign / active.totalPanePixels) * 100
      pendingDeltaRef.current = deltaPercent

      if (rafRef.current === null) {
        rafRef.current = requestAnimationFrame(() => {
          rafRef.current = null
          const latestDelta = pendingDeltaRef.current
          const latestActive = dragRef.current
          if (
            latestDelta !== null &&
            latestActive &&
            paneIdsSignatureRef.current === latestActive.paneIdsSignature
          ) {
            pendingDeltaRef.current = null
            groupCtxRef.current?.applyResize(handleIndex, latestDelta, latestActive.startSizes)
          }
        })
      }
    }

    const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
      onPointerUp?.(event)
      if (dragRef.current?.pointerId === event.pointerId) {
        endDrag(event.currentTarget)
      }
    }

    const handlePointerCancel = (event: PointerEvent<HTMLDivElement>) => {
      onPointerCancel?.(event)
      if (dragRef.current?.pointerId === event.pointerId) {
        endDrag(event.currentTarget)
      }
    }

    const handleLostPointerCapture = (event: PointerEvent<HTMLDivElement>) => {
      onLostPointerCapture?.(event)
      if (dragRef.current?.pointerId === event.pointerId) {
        endDrag()
      }
    }

    const handleDoubleClick = (event: MouseEvent<HTMLDivElement>) => {
      onDoubleClick?.(event)
      if (disabled || !groupCtx || event.defaultPrevented) return
      groupCtx.applyResetPair(handleIndex)
    }

    const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
      onKeyDown?.(event)
      if (disabled || !groupCtx || event.defaultPrevented) return

      const containerEl = groupCtx.containerRef.current
      const dir = containerEl && getComputedStyle(containerEl).direction === 'rtl' ? 'rtl' : 'ltr'
      const action = resolvePanelHandleKeyAction({
        key: event.key,
        orientation,
        dir,
        step: groupCtx.keyboardResizeBy,
        shiftKey: event.shiftKey
      })
      if (!action) return

      event.preventDefault()

      if (action.type === 'delta') {
        groupCtx.applyResize(handleIndex, action.delta)
        return
      }
      if (action.type === 'min') {
        groupCtx.applyResize(handleIndex, -100)
        return
      }
      if (action.type === 'max') {
        groupCtx.applyResize(handleIndex, 100)
        return
      }
      if (action.type === 'toggle-collapse') {
        if (leadingConstraints?.collapsible) {
          groupCtx.applyToggleCollapse(handleIndex)
        } else if (trailingConstraints?.collapsible) {
          groupCtx.applyToggleCollapse(handleIndex + 1)
        }
      }
    }

    const handleProps = getPanelResizeHandleProps({
      groupOrientation: orientation,
      valueNow: leadingSize,
      valueMin: leadingConstraints?.collapsible ? leadingConstraints.collapsedSize : leadingConstraints?.minSize,
      valueMax: leadingConstraints?.maxSize,
      controlsId,
      disabled,
      resizing: isResizing
    })

    const { messages } = usePactConfig()
    const defaultAriaLabel =
      props['aria-label'] === undefined && props['aria-labelledby'] === undefined
        ? messages.resizePanels
        : undefined

    return (
      <div
        ref={ref}
        {...handleProps}
        aria-label={defaultAriaLabel}
        className={clsx('pd-panel-resize-handle', className)}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onLostPointerCapture={handleLostPointerCapture}
        onDoubleClick={handleDoubleClick}
        onKeyDown={handleKeyDown}
        {...props}
      />
    )
  }
)
;(PanelResizeHandle as unknown as Record<symbol, boolean>)[PANEL_HANDLE_MARKER] = true

export default PanelResizeHandle

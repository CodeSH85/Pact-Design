import {
  Children,
  cloneElement,
  createContext,
  isValidElement,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type FocusEvent,
  type HTMLAttributes,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
  type Ref
} from 'react'
import { createPortal } from 'react-dom'
import { clsx } from 'clsx'
import {
  bindDismissableLayer,
  getFloatingContainerStyle,
  getPlacementSide,
  normalizeFloatingPlacement,
  trackFloatingPosition,
  type FloatingPlacement,
  type FloatingSide
} from '@pact-design/core/kernel'
import {
  createTooltipCore,
  getTooltipContentProps,
  getTooltipTriggerAriaProps,
  type TooltipCore,
  type TooltipPlacement
} from '@pact-design/core/tooltip'
import { assignRef, getElementRef, useCoreStore } from '../../internal/index.ts'
import { usePortalContainer, type PortalContainer } from '../../provider/index.ts'

export type { TooltipPlacement }

interface TooltipContextValue {
  tooltipId: string
  open: boolean
  triggerEl: HTMLElement | null
  closeImmediately: () => void
}

const TooltipContext = createContext<TooltipContextValue | null>(null)

export interface TooltipTriggerProps {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  delay?: number
  closeDelay?: number
  disabled?: boolean
  children: ReactNode
}

export function TooltipTrigger({
  open,
  defaultOpen = false,
  onOpenChange,
  delay = 300,
  closeDelay = 0,
  disabled = false,
  children
}: TooltipTriggerProps) {
  const tooltipId = useId()
  const [triggerEl, setTriggerEl] = useState<HTMLElement | null>(null)
  const onOpenChangeRef = useRef(onOpenChange)
  onOpenChangeRef.current = onOpenChange

  const coreRef = useRef<TooltipCore | null>(null)
  if (!coreRef.current) {
    coreRef.current = createTooltipCore({
      id: tooltipId,
      defaultOpen,
      delay,
      closeDelay,
      onOpenChange: (next) => onOpenChangeRef.current?.(next)
    })
  }
  const coreState = useCoreStore(coreRef.current.store)
  const isControlled = open !== undefined
  const isOpen = !disabled && (isControlled ? open : coreState.open)

  useEffect(() => {
    const core = coreRef.current
    return () => core?.cleanup()
  }, [])

  useEffect(() => {
    if (!isOpen) return
    return bindDismissableLayer({
      id: tooltipId,
      dismissOnPointerOutside: false,
      onDismiss: (reason) => {
        if (reason === 'escape') {
          if (isControlled) {
            onOpenChangeRef.current?.(false)
          } else {
            coreRef.current?.close(true)
          }
        }
      }
    })
  }, [isOpen, isControlled, tooltipId])

  const openTooltip = (immediate = false) => {
    if (disabled) return
    if (isControlled) {
      onOpenChangeRef.current?.(true)
    } else {
      coreRef.current?.open(immediate)
    }
  }

  const closeTooltip = (immediate = false) => {
    if (isControlled) {
      onOpenChangeRef.current?.(false)
    } else {
      coreRef.current?.close(immediate)
    }
  }

  const childNodes = Children.toArray(children)
  const [rawTrigger, ...rest] = childNodes

  let triggerNode: ReactNode = rawTrigger
  if (isValidElement(rawTrigger)) {
    const el = rawTrigger as ReactElement<{
      ref?: Ref<HTMLElement>
      onPointerEnter?: (e: PointerEvent<HTMLElement>) => void
      onPointerLeave?: (e: PointerEvent<HTMLElement>) => void
      onPointerDown?: (e: PointerEvent<HTMLElement>) => void
      onFocus?: (e: FocusEvent<HTMLElement>) => void
      onBlur?: (e: FocusEvent<HTMLElement>) => void
      'aria-describedby'?: string
    }>

    const triggerAria = getTooltipTriggerAriaProps({ tooltipId, open: isOpen })
    const mergedDescribedBy = [el.props['aria-describedby'], triggerAria['aria-describedby']]
      .filter(Boolean)
      .join(' ') || undefined

    const childRef = getElementRef<HTMLElement>(el)

    triggerNode = cloneElement(el, {
      ref: (node: HTMLElement | null) => {
        setTriggerEl(node)
        assignRef(childRef, node)
      },
      'aria-describedby': mergedDescribedBy,
      onPointerEnter: (event: PointerEvent<HTMLElement>) => {
        el.props.onPointerEnter?.(event)
        if (event.pointerType !== 'touch') {
          openTooltip(false)
        }
      },
      onPointerLeave: (event: PointerEvent<HTMLElement>) => {
        el.props.onPointerLeave?.(event)
        closeTooltip(false)
      },
      onPointerDown: (event: PointerEvent<HTMLElement>) => {
        el.props.onPointerDown?.(event)
        closeTooltip(true)
      },
      onFocus: (event: FocusEvent<HTMLElement>) => {
        el.props.onFocus?.(event)
        openTooltip(true)
      },
      onBlur: (event: FocusEvent<HTMLElement>) => {
        el.props.onBlur?.(event)
        closeTooltip(true)
      }
    })
  }

  return (
    <TooltipContext.Provider
      value={{
        tooltipId,
        open: isOpen,
        triggerEl,
        closeImmediately: () => closeTooltip(true)
      }}
    >
      {triggerNode}
      {rest}
    </TooltipContext.Provider>
  )
}

export interface TooltipProps extends HTMLAttributes<HTMLDivElement> {
  placement?: TooltipPlacement | 'top start' | 'top end' | 'bottom start' | 'bottom end' | 'left top' | 'left bottom' | 'right top' | 'right bottom' | 'start' | 'end'
  offset?: number
  crossOffset?: number
  showArrow?: boolean
  portalContainer?: PortalContainer
  children?: ReactNode
}

export function Tooltip({
  placement = 'top',
  offset = 6,
  crossOffset = 0,
  showArrow = false,
  portalContainer,
  className,
  style,
  children,
  ...props
}: TooltipProps) {
  const ctx = useContext(TooltipContext)
  const floatingRef = useRef<HTMLDivElement>(null)
  const resolvedPortalContainer = usePortalContainer(portalContainer)
  const normalizedPlacement: FloatingPlacement = normalizeFloatingPlacement(placement)
  const [resolvedSide, setResolvedSide] = useState<FloatingSide>(
    () => getPlacementSide(normalizedPlacement)
  )
  const [positioned, setPositioned] = useState(false)

  useLayoutEffect(() => {
    if (!ctx?.open || !ctx.triggerEl || !floatingRef.current) {
      setPositioned(false)
      return
    }
    setPositioned(false)
    return trackFloatingPosition(ctx.triggerEl, floatingRef.current, {
      placement: normalizedPlacement,
      offset,
      crossOffset,
      strategy: 'fixed',
      onPlacementChange: (_placement, side) => {
        setResolvedSide(side)
        setPositioned(true)
      }
    })
  }, [ctx?.open, ctx?.triggerEl, normalizedPlacement, offset, crossOffset])

  if (!ctx?.open || !resolvedPortalContainer) {
    return null
  }

  const contentProps = getTooltipContentProps({
    tooltipId: ctx.tooltipId,
    side: resolvedSide,
    entering: positioned
  })
  const floatingStyle = getFloatingContainerStyle({
    placement: normalizedPlacement,
    strategy: 'fixed'
  })

  return createPortal(
    <div
      ref={floatingRef}
      {...contentProps}
      className={clsx('pd-reset', 'pd-tooltip', className)}
      style={{
        ...floatingStyle,
        ...(!positioned ? { opacity: 0 } : {}),
        ...style
      }}
      {...props}
    >
      {showArrow && (
        <span className="pd-tooltip-arrow" data-placement={resolvedSide} aria-hidden="true">
          <svg width={8} height={8} viewBox="0 0 8 8" aria-hidden="true">
            <path d="M0 0 L4 4 L8 0" />
          </svg>
        </span>
      )}
      {children}
    </div>,
    resolvedPortalContainer
  )
}

export default Tooltip

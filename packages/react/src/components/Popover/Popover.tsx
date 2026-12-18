import {
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactNode
} from 'react'
import { createPortal } from 'react-dom'
import { clsx } from 'clsx'
import {
  bindDismissableLayer,
  getFloatingContainerStyle,
  getPlacementSide,
  normalizeFloatingPlacement,
  restoreFocus,
  trackFloatingPosition,
  type FloatingPlacement,
  type FloatingSide
} from '@pact-design/core/kernel'
import {
  getPopoverContentProps,
  type PopoverPlacement
} from '@pact-design/core/popover'
import {
  Dialog,
  DialogTrigger,
  OverlayTriggerContext,
  type DialogProps,
  type DialogTriggerProps
} from '../../internal/Dialog/index.ts'
import { usePortalContainer, type PortalContainer } from '../../provider/index.ts'

export type { PopoverPlacement }

export interface PopoverContentProps extends HTMLAttributes<HTMLDivElement> {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  placement?: PopoverPlacement | 'top start' | 'top end' | 'bottom start' | 'bottom end' | 'left top' | 'left bottom' | 'right top' | 'right bottom' | 'start' | 'end'
  offset?: number
  crossOffset?: number
  sameWidth?: boolean
  showArrow?: boolean
  triggerRef?: { current: HTMLElement | null }
  portalContainer?: PortalContainer
  children?: ReactNode
}

export function PopoverContent({
  open,
  onOpenChange,
  placement = 'bottom',
  offset = 6,
  crossOffset = 0,
  sameWidth = false,
  showArrow = false,
  triggerRef,
  portalContainer,
  className,
  style,
  children,
  ...props
}: PopoverContentProps) {
  const layerId = useId()
  const overlayCtx = useContext(OverlayTriggerContext)
  const floatingRef = useRef<HTMLDivElement>(null)
  const resolvedPortalContainer = usePortalContainer(portalContainer)
  const normalizedPlacement: FloatingPlacement = normalizeFloatingPlacement(placement)
  const [resolvedSide, setResolvedSide] = useState<FloatingSide>(
    () => getPlacementSide(normalizedPlacement)
  )
  const [positioned, setPositioned] = useState(false)

  const isControlledByProp = open !== undefined
  const isOpen = isControlledByProp ? open : (overlayCtx?.open ?? false)
  const anchorEl = triggerRef?.current ?? overlayCtx?.triggerEl ?? null
  const isControlledByPropRef = useRef(isControlledByProp)
  isControlledByPropRef.current = isControlledByProp
  const onOpenChangeRef = useRef(onOpenChange)
  onOpenChangeRef.current = onOpenChange
  const overlayCtxRef = useRef(overlayCtx)
  overlayCtxRef.current = overlayCtx

  const setOpen = useCallback((next: boolean) => {
    onOpenChangeRef.current?.(next)
    if (!isControlledByPropRef.current) {
      overlayCtxRef.current?.setOpen(next)
    }
  }, [])

  const close = useCallback(() => {
    onOpenChangeRef.current?.(false)
    if (!isControlledByPropRef.current) {
      overlayCtxRef.current?.close()
    }
  }, [])

  const openOrigin = overlayCtx?.openOrigin ?? 'pointer'
  const childOverlayContext = useMemo(
    () => ({
      open: isOpen,
      setOpen,
      close,
      triggerEl: anchorEl,
      modal: false,
      openOrigin
    }),
    [isOpen, setOpen, close, anchorEl, openOrigin]
  )

  useLayoutEffect(() => {
    if (!isOpen || !anchorEl || !floatingRef.current) {
      setPositioned(false)
      return
    }
    setPositioned(false)
    return trackFloatingPosition(anchorEl, floatingRef.current, {
      placement: normalizedPlacement,
      offset,
      crossOffset,
      sameWidth,
      strategy: 'fixed',
      onPlacementChange: (_p, side) => {
        setResolvedSide(side)
        setPositioned(true)
      }
    })
  }, [isOpen, anchorEl, normalizedPlacement, offset, crossOffset, sameWidth])

  useEffect(() => {
    if (!isOpen) return
    const floatingEl = floatingRef.current
    const active = document.activeElement
    const previouslyFocused = active && !floatingEl?.contains(active) ? active : anchorEl
    let dismissedByOutsidePointer = false
    const unbind = bindDismissableLayer({
      id: layerId,
      contains: (target) => {
        if (!(target instanceof Node)) return false
        return Boolean(
          floatingEl?.contains(target) ||
          anchorEl?.contains(target)
        )
      },
      onDismiss: (reason) => {
        dismissedByOutsidePointer = reason === 'pointer-outside'
        onOpenChangeRef.current?.(false)
        overlayCtxRef.current?.close()
      }
    })

    return () => {
      unbind()
      if (
        !dismissedByOutsidePointer &&
        (!document.activeElement || document.activeElement === document.body || floatingEl?.contains(document.activeElement))
      ) {
        restoreFocus(previouslyFocused)
      }
    }
  }, [isOpen, layerId, anchorEl])

  if (!isOpen || !resolvedPortalContainer) {
    return null
  }

  const contentProps = getPopoverContentProps({ side: resolvedSide, entering: positioned })
  const floatingStyle = getFloatingContainerStyle({
    placement: normalizedPlacement,
    strategy: 'fixed',
    sameWidth
  })

  return createPortal(
    <OverlayTriggerContext.Provider value={childOverlayContext}>
      <div
        ref={floatingRef}
        {...contentProps}
        className={clsx('pd-popover', className)}
        style={{
          ...floatingStyle,
          ...(!positioned ? { opacity: 0, pointerEvents: 'none' } : {}),
          ...style
        }}
        {...props}
      >
        {showArrow && (
          <span className="pd-popover-arrow" data-placement={resolvedSide} aria-hidden="true">
            <svg width={12} height={12} viewBox="0 0 12 12">
              <path d="M0 0 L6 6 L12 0" />
            </svg>
          </span>
        )}
        {children}
      </div>
    </OverlayTriggerContext.Provider>,
    resolvedPortalContainer
  )
}

export interface PopoverDialogProps extends DialogProps {
  children?: ReactNode
}

export function PopoverDialog({ children, ...props }: PopoverDialogProps) {
  return <Dialog {...props}>{children}</Dialog>
}

export const PopoverTrigger = DialogTrigger

export interface PopoverProps extends Omit<DialogTriggerProps, 'children'> {
  trigger?: ReactNode
  contentProps?: Omit<PopoverContentProps, 'children'>
  dialogProps?: PopoverDialogProps
  children?: ReactNode
}

export function Popover({
  trigger,
  contentProps,
  dialogProps,
  children,
  ...props
}: PopoverProps) {
  if (trigger) {
    return (
      <DialogTrigger {...props}>
        {trigger}
        <PopoverContent {...contentProps}>
          <PopoverDialog {...dialogProps}>
            {children}
          </PopoverDialog>
        </PopoverContent>
      </DialogTrigger>
    )
  }

  return <DialogTrigger {...props}>{children}</DialogTrigger>
}

export default Popover

import {
  useContext,
  useEffect,
  useId,
  useRef,
  type HTMLAttributes,
  type MouseEvent,
  type ReactNode
} from 'react'
import { createPortal } from 'react-dom'
import { clsx } from 'clsx'
import {
  bindDismissableLayer,
  isolateOutsideContent,
  lockBodyScroll,
  trapFocus
} from '@pact-design/core/kernel'
import {
  getSheetBackdropStyle,
  getSheetOverlayLayoutStyle,
  getSheetPanelProps,
  type SheetPosition,
  type SheetSize
} from '@pact-design/core/sheet'
import {
  Dialog,
  DialogBody,
  DialogCloseButton,
  DialogFooter,
  DialogHeader,
  DialogTrigger,
  OverlayTriggerContext,
  type DialogBodyProps,
  type DialogCloseButtonProps,
  type DialogFooterProps,
  type DialogHeaderProps,
  type DialogIcons,
  type DialogProps,
  type DialogTriggerProps
} from '../../internal/Dialog/index.ts'

export type { SheetPosition, SheetSize }
export type SheetIcons = DialogIcons
export type SheetTriggerProps = DialogTriggerProps

export const SheetTrigger = DialogTrigger

export interface SheetBackdropProps extends HTMLAttributes<HTMLDivElement> {}

export function SheetBackdrop({ className, style, ...props }: SheetBackdropProps) {
  return (
    <div
      data-stack-index="0"
      data-entering=""
      className={clsx('pd-sheet-backdrop', className)}
      style={{ ...getSheetBackdropStyle(), ...style }}
      aria-hidden="true"
      {...props}
    />
  )
}

export interface SheetOverlayProps extends HTMLAttributes<HTMLDivElement> {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  position?: SheetPosition
  dismissable?: boolean
  backdropClassName?: string
  backdropProps?: SheetBackdropProps
  children?: ReactNode
}

export function SheetOverlay({
  open,
  onOpenChange,
  position = 'right',
  dismissable = true,
  className,
  backdropClassName,
  backdropProps,
  style,
  children,
  ...props
}: SheetOverlayProps) {
  const layerId = useId()
  const overlayCtx = useContext(OverlayTriggerContext)
  const overlayRef = useRef<HTMLDivElement>(null)

  const isOpen = open ?? overlayCtx?.open ?? false
  const close = () => {
    onOpenChange?.(false)
    overlayCtx?.close()
  }

  useEffect(() => {
    if (!isOpen) return
    const panelEl = overlayRef.current?.querySelector<HTMLElement>('.pd-sheet-panel') ?? overlayRef.current
    // Capture focus before marking background inert, and remove inert before restoring focus
    const releaseFocus = trapFocus(panelEl)
    const releaseInert = isolateOutsideContent(overlayRef.current)
    const unlockScroll = lockBodyScroll()
    const unbindLayer = bindDismissableLayer({
      id: layerId,
      contains: (target) => Boolean(target instanceof Node && panelEl?.contains(target)),
      onDismiss: (reason) => {
        if (reason === 'escape' && dismissable) {
          onOpenChange?.(false)
          overlayCtx?.close()
        }
      }
    })

    return () => {
      unbindLayer()
      unlockScroll()
      releaseInert()
      releaseFocus()
    }
  }, [isOpen, layerId, dismissable, onOpenChange, overlayCtx])

  if (!isOpen || typeof document === 'undefined') {
    return null
  }

  const handleBackdropMouseDown = (event: MouseEvent<HTMLDivElement>) => {
    backdropProps?.onMouseDown?.(event)
    if (!event.defaultPrevented && dismissable) {
      close()
    }
  }

  return createPortal(
    <OverlayTriggerContext.Provider
      value={{
        open: isOpen,
        setOpen: (next) => {
          onOpenChange?.(next)
          overlayCtx?.setOpen(next)
        },
        close,
        triggerEl: overlayCtx?.triggerEl ?? null,
        modal: true
      }}
    >
      <div
        ref={overlayRef}
        className={clsx('pd-sheet-overlay', className)}
        style={{ ...getSheetOverlayLayoutStyle(position), ...style }}
        {...props}
      >
        <SheetBackdrop
          {...backdropProps}
          className={backdropClassName ?? backdropProps?.className}
          onMouseDown={handleBackdropMouseDown}
        />
        {children}
      </div>
    </OverlayTriggerContext.Provider>,
    document.body
  )
}

export interface SheetPanelProps extends HTMLAttributes<HTMLDivElement> {
  position?: SheetPosition
  size?: SheetSize
  children?: ReactNode
}

export function SheetPanel({
  position = 'right',
  size = 'md',
  className,
  children,
  ...props
}: SheetPanelProps) {
  return (
    <div
      {...getSheetPanelProps({ position, size })}
      className={clsx('pd-sheet-panel', className)}
      {...props}
    >
      {children}
    </div>
  )
}

export interface SheetContentProps extends DialogProps {
  className?: string
  children?: ReactNode
}

export function SheetContent({ className, children, ...props }: SheetContentProps) {
  return (
    <Dialog className={clsx('pd-sheet-content', className)} {...props}>
      {children}
    </Dialog>
  )
}

export type SheetCloseButtonProps = DialogCloseButtonProps

export function SheetCloseButton(props: SheetCloseButtonProps) {
  return <DialogCloseButton {...props} />
}

export type SheetHeaderProps = DialogHeaderProps

export function SheetHeader(props: SheetHeaderProps) {
  return <DialogHeader {...props} />
}

export type SheetBodyProps = DialogBodyProps

export function SheetBody(props: SheetBodyProps) {
  return <DialogBody {...props} />
}

export type SheetFooterProps = DialogFooterProps

export function SheetFooter(props: SheetFooterProps) {
  return <DialogFooter {...props} />
}

export interface SheetProps extends Omit<DialogTriggerProps, 'children'> {
  trigger?: ReactNode
  title?: ReactNode
  description?: ReactNode
  footer?: ReactNode
  position?: SheetPosition
  dismissable?: boolean
  size?: SheetSize
  icons?: SheetIcons
  overlayClassName?: string
  panelClassName?: string
  contentClassName?: string
  children?: ReactNode
}

export function Sheet({
  trigger,
  title,
  description,
  footer,
  position = 'right',
  dismissable = true,
  size = 'md',
  icons,
  overlayClassName,
  panelClassName,
  contentClassName,
  open,
  defaultOpen,
  onOpenChange,
  children
}: SheetProps) {
  const overlay = (
    <SheetOverlay
      position={position}
      dismissable={dismissable}
      open={trigger ? undefined : open}
      onOpenChange={trigger ? undefined : onOpenChange}
      className={overlayClassName}
    >
      <SheetPanel
        position={position}
        size={size}
        className={panelClassName}
      >
        <SheetContent className={contentClassName}>
          {(title || description) && (
            <SheetHeader title={title} description={description} icons={icons} />
          )}
          <SheetBody>{children}</SheetBody>
          {footer && <SheetFooter>{footer}</SheetFooter>}
        </SheetContent>
      </SheetPanel>
    </SheetOverlay>
  )

  if (trigger) {
    return (
      <SheetTrigger open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
        {trigger}
        {overlay}
      </SheetTrigger>
    )
  }

  if (open !== undefined) {
    return overlay
  }

  return (
    <SheetTrigger open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
      {children}
    </SheetTrigger>
  )
}

export default Sheet

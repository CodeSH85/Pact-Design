import {
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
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
  getModalOverlayProps,
  getModalPanelProps,
  type ModalSize
} from '@pact-design/core/modal'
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
import { usePortalContainer, type PortalContainer } from '../../provider/index.ts'

export type { ModalSize }
export type ModalIcons = DialogIcons

export interface ModalContentProps extends HTMLAttributes<HTMLDivElement> {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  size?: ModalSize
  dismissable?: boolean
  overlayClassName?: string
  portalContainer?: PortalContainer
  children?: ReactNode
}

export function ModalContent({
  open,
  onOpenChange,
  size = 'md',
  dismissable = true,
  className,
  overlayClassName,
  portalContainer,
  children,
  ...props
}: ModalContentProps) {
  const layerId = useId()
  const overlayCtx = useContext(OverlayTriggerContext)
  const overlayRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const resolvedPortalContainer = usePortalContainer(portalContainer)

  const isControlledByProp = open !== undefined
  const isOpen = isControlledByProp ? open : (overlayCtx?.open ?? false)
  const isControlledByPropRef = useRef(isControlledByProp)
  isControlledByPropRef.current = isControlledByProp
  const dismissableRef = useRef(dismissable)
  dismissableRef.current = dismissable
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

  const triggerEl = isControlledByProp ? null : (overlayCtx?.triggerEl ?? null)
  const childOverlayContext = useMemo(
    () => ({
      open: isOpen,
      setOpen,
      close,
      triggerEl,
      modal: true
    }),
    [isOpen, setOpen, close, triggerEl]
  )

  useEffect(() => {
    if (!isOpen) return
    // Capture focus before marking background inert, and remove inert before restoring focus
    const releaseFocus = trapFocus(panelRef.current)
    const releaseInert = isolateOutsideContent(overlayRef.current)
    const unlockScroll = lockBodyScroll()
    const unbindLayer = bindDismissableLayer({
      id: layerId,
      contains: (target) => Boolean(target instanceof Node && panelRef.current?.contains(target)),
      onDismiss: (reason) => {
        if (reason === 'escape' && dismissableRef.current) {
          close()
        }
      }
    })

    return () => {
      unbindLayer()
      unlockScroll()
      releaseInert()
      releaseFocus()
    }
  }, [isOpen, layerId, close])

  if (!isOpen || !resolvedPortalContainer) {
    return null
  }

  const handleOverlayMouseDown = (event: MouseEvent<HTMLDivElement>) => {
    if (dismissable && event.target === event.currentTarget) {
      close()
    }
  }

  return createPortal(
    <OverlayTriggerContext.Provider value={childOverlayContext}>
      <div
        ref={overlayRef}
        {...getModalOverlayProps()}
        className={clsx('pd-modal-overlay', overlayClassName)}
        onMouseDown={handleOverlayMouseDown}
      >
        <div
          ref={panelRef}
          {...getModalPanelProps({ size })}
          className={clsx('pd-modal', className)}
          {...props}
        >
          {children}
        </div>
      </div>
    </OverlayTriggerContext.Provider>,
    resolvedPortalContainer
  )
}

export interface ModalDialogProps extends DialogProps {
  children?: ReactNode
}

export function ModalDialog({ className, children, ...props }: ModalDialogProps) {
  return (
    <Dialog
      className={clsx('pd-modal-dialog', className)}
      {...props}
    >
      {children}
    </Dialog>
  )
}

export type ModalCloseButtonProps = DialogCloseButtonProps

export function ModalCloseButton(props: ModalCloseButtonProps) {
  return <DialogCloseButton {...props} />
}

export type ModalHeaderProps = DialogHeaderProps

export function ModalHeader(props: ModalHeaderProps) {
  return <DialogHeader {...props} />
}

export type ModalBodyProps = DialogBodyProps

export function ModalBody(props: ModalBodyProps) {
  return <DialogBody {...props} />
}

export type ModalFooterProps = DialogFooterProps

export function ModalFooter(props: ModalFooterProps) {
  return <DialogFooter {...props} />
}

export const ModalTrigger = DialogTrigger

export interface ModalProps extends Omit<DialogTriggerProps, 'children'> {
  trigger?: ReactNode
  title?: ReactNode
  description?: ReactNode
  footer?: ReactNode
  dismissable?: boolean
  size?: ModalSize
  icons?: ModalIcons
  portalContainer?: PortalContainer
  children?: ReactNode
}

export function Modal({
  trigger,
  title,
  description,
  footer,
  size = 'md',
  dismissable = true,
  icons,
  portalContainer,
  children,
  ...props
}: ModalProps) {
  if (trigger) {
    return (
      <DialogTrigger {...props}>
        {trigger}
        <ModalContent size={size} dismissable={dismissable} portalContainer={portalContainer}>
          <ModalDialog>
            {(title || description) && (
              <ModalHeader title={title} description={description} icons={icons} />
            )}
            {children}
            {footer && <ModalFooter>{footer}</ModalFooter>}
          </ModalDialog>
        </ModalContent>
      </DialogTrigger>
    )
  }

  return <DialogTrigger {...props}>{children}</DialogTrigger>
}

export default Modal

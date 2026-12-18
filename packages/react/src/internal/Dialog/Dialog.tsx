import {
  Children,
  cloneElement,
  createContext,
  isValidElement,
  useCallback,
  useContext,
  useId,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type Ref
} from 'react'
import { clsx } from 'clsx'
import {
  createDialogIds,
  createOverlayOpenCore,
  getDialogProps,
  type DialogIds,
  type DialogRole,
  type OverlayOpenCore
} from '@pact-design/core/dialog'
import {
  Button,
  type ButtonActionProps,
  type ButtonColor,
  type ButtonRadius,
  type ButtonSize,
  type ButtonVariant
} from '../../components/Button/index.ts'
import { renderIcon, type IconSlot } from '../../icons/index.ts'
import { usePactConfig } from '../../provider/index.ts'
import { assignRef, getElementRef } from '../refs.ts'
import { useCoreStore } from '../useCoreStore.ts'

export type OverlayOpenOrigin = 'pointer' | 'keyboard'

export interface OverlayTriggerContextValue {
  open: boolean
  setOpen: (nextOpen: boolean) => void
  close: () => void
  triggerEl: HTMLElement | null
  modal: boolean
  openOrigin?: OverlayOpenOrigin
}

export const OverlayTriggerContext = createContext<OverlayTriggerContextValue | null>(null)

interface DialogContextValue {
  ids: DialogIds
  close: () => void
  setHasTitle: (present: boolean) => void
  setHasDescription: (present: boolean) => void
}

const DialogContext = createContext<DialogContextValue | null>(null)

export interface DialogTriggerProps {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  children?: ReactNode
}

interface OverlayTriggerProps extends DialogTriggerProps {
  haspopup?: 'dialog' | 'menu'
  openOnArrowKeys?: boolean
}

export function OverlayTrigger({
  open,
  defaultOpen = false,
  onOpenChange,
  haspopup = 'dialog',
  openOnArrowKeys = false,
  children
}: OverlayTriggerProps) {
  const [triggerEl, setTriggerEl] = useState<HTMLElement | null>(null)
  const [openOrigin, setOpenOrigin] = useState<OverlayOpenOrigin>('pointer')
  const coreRef = useRef<OverlayOpenCore | null>(null)
  if (!coreRef.current) {
    coreRef.current = createOverlayOpenCore(defaultOpen)
  }
  const coreState = useCoreStore(coreRef.current.store)
  const isControlled = open !== undefined
  const isOpen = isControlled ? open : coreState.open

  const setOpen = useCallback((nextOpen: boolean) => {
    if (!isControlled) {
      coreRef.current?.setOpen(nextOpen)
    }
    onOpenChange?.(nextOpen)
  }, [isControlled, onOpenChange])

  const close = useCallback(() => setOpen(false), [setOpen])

  const nodes = Children.toArray(children)
  const [rawTrigger, ...rest] = nodes
  let triggerNode: ReactNode = rawTrigger

  if (isValidElement(rawTrigger)) {
    const el = rawTrigger as ReactElement<{
      ref?: Ref<HTMLElement>
      onClick?: (event: MouseEvent<HTMLElement>) => void
      onKeyDown?: (event: KeyboardEvent<HTMLElement>) => void
      'aria-expanded'?: boolean | 'true' | 'false'
      'aria-haspopup'?: string
    }>

    const childRef = getElementRef<HTMLElement>(el)

    triggerNode = cloneElement(el, {
      ref: (node: HTMLElement | null) => {
        setTriggerEl(node)
        assignRef(childRef, node)
      },
      'aria-expanded': isOpen,
      'aria-haspopup': el.props['aria-haspopup'] ?? haspopup,
      onClick: (event: MouseEvent<HTMLElement>) => {
        el.props.onClick?.(event)
        if (!event.defaultPrevented) {
          if (!isOpen) {
            setOpenOrigin(event.detail === 0 ? 'keyboard' : 'pointer')
          }
          setOpen(!isOpen)
        }
      },
      ...(openOnArrowKeys
        ? {
          onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
            el.props.onKeyDown?.(event)
            if (
              !event.defaultPrevented &&
              !isOpen &&
              event.currentTarget.getAttribute('aria-disabled') !== 'true' &&
              (event.key === 'ArrowDown' || event.key === 'ArrowUp')
            ) {
              event.preventDefault()
              setOpenOrigin('keyboard')
              setOpen(true)
            }
          }
        }
        : {})
    })
  }

  const contextValue = useMemo<OverlayTriggerContextValue>(
    () => ({ open: isOpen, setOpen, close, triggerEl, modal: false, openOrigin }),
    [isOpen, setOpen, close, triggerEl, openOrigin]
  )

  return (
    <OverlayTriggerContext.Provider value={contextValue}>
      {triggerNode}
      {rest}
    </OverlayTriggerContext.Provider>
  )
}

export function DialogTrigger(props: DialogTriggerProps) {
  return <OverlayTrigger {...props} haspopup="dialog" />
}

export interface DialogProps extends Omit<HTMLAttributes<HTMLElement>, 'role'> {
  role?: DialogRole
  children?: ReactNode
}

export function Dialog({
  role = 'dialog',
  'aria-label': ariaLabel,
  className,
  children,
  ...props
}: DialogProps) {
  const baseId = useId()
  const ids = useMemo(() => createDialogIds(baseId), [baseId])
  const overlayCtx = useContext(OverlayTriggerContext)
  const [hasTitle, setHasTitle] = useState(false)
  const [hasDescription, setHasDescription] = useState(false)
  const close = useCallback(() => overlayCtx?.close(), [overlayCtx])

  const coreProps = getDialogProps({
    ids,
    role,
    modal: overlayCtx?.modal ?? false,
    hasTitle,
    hasDescription,
    ariaLabel
  })

  return (
    <DialogContext.Provider value={{ ids, close, setHasTitle, setHasDescription }}>
      <section
        {...coreProps}
        className={clsx('pd-dialog', className)}
        {...props}
      >
        {children}
      </section>
    </DialogContext.Provider>
  )
}

export interface DialogIcons {
  close?: IconSlot
}

export interface DialogCloseButtonProps
  extends Omit<ButtonActionProps, 'variant' | 'color' | 'size' | 'radius' | 'icon'> {
  variant?: ButtonVariant
  color?: ButtonColor
  size?: ButtonSize
  radius?: ButtonRadius
  icon?: boolean
  icons?: DialogIcons
}

export function DialogCloseButton({
  'aria-label': ariaLabel,
  variant = 'ghost',
  color = 'neutral',
  size = 'xs',
  radius = 'xs',
  icon = true,
  icons,
  className,
  onClick,
  children,
  ...props
}: DialogCloseButtonProps) {
  const dialogCtx = useContext(DialogContext)
  const overlayCtx = useContext(OverlayTriggerContext)
  const { messages } = usePactConfig()
  const resolvedAriaLabel = ariaLabel ?? messages.close

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    onClick?.(event)
    if (!event.defaultPrevented) {
      if (dialogCtx) dialogCtx.close()
      else overlayCtx?.close()
    }
  }

  return (
    <Button
      variant={variant}
      color={color}
      size={size}
      radius={radius}
      icon={icon}
      aria-label={resolvedAriaLabel}
      className={clsx('pd-dialog-close', className)}
      onClick={handleClick}
      {...props}
    >
      {children ?? renderIcon(icons?.close, 'close', 'pd-dialog-close-icon')}
    </Button>
  )
}

export interface DialogHeaderProps extends Omit<HTMLAttributes<HTMLHeadingElement>, 'title'> {
  title?: ReactNode
  description?: ReactNode
  showCloseButton?: boolean
  icons?: DialogIcons
  className?: string
  children?: ReactNode
}

export function DialogHeader({
  title,
  description,
  showCloseButton = true,
  icons,
  className,
  children,
  ...props
}: DialogHeaderProps) {
  const dialogCtx = useContext(DialogContext)
  const titleId = dialogCtx?.ids.titleId
  const descriptionId = dialogCtx?.ids.descriptionId

  // Synchronize aria-labelledby/aria-describedby flags on initial render via ref callback
  const titleRef = useCallback((node: HTMLHeadingElement | null) => {
    dialogCtx?.setHasTitle(Boolean(node))
  }, [dialogCtx])

  const descriptionRef = useCallback((node: HTMLParagraphElement | null) => {
    dialogCtx?.setHasDescription(Boolean(node))
  }, [dialogCtx])

  return (
    <div className={clsx('pd-dialog-header', className)}>
      <div className="pd-dialog-header-content">
        {title && (
          <h2 ref={titleRef} id={titleId} className="pd-dialog-title" {...props}>
            {title}
          </h2>
        )}
        {description && (
          <p ref={descriptionRef} id={descriptionId} className="pd-dialog-description">
            {description}
          </p>
        )}
        {children}
      </div>

      {showCloseButton && <DialogCloseButton icons={icons} />}
    </div>
  )
}

export interface DialogBodyProps {
  className?: string
  children?: ReactNode
}

export function DialogBody({ className, children }: DialogBodyProps) {
  return (
    <div className={clsx('pd-dialog-body', className)}>
      {children}
    </div>
  )
}

export interface DialogFooterProps {
  className?: string
  children?: ReactNode
}

export function DialogFooter({ className, children }: DialogFooterProps) {
  return (
    <div className={clsx('pd-dialog-footer', className)}>
      {children}
    </div>
  )
}

import {
  createContext,
  useContext,
  type FocusEvent,
  type HTMLAttributes,
  type ReactElement,
  type ReactNode
} from 'react'
import { createPortal } from 'react-dom'
import { clsx } from 'clsx'
import {
  getToastItemProps,
  getToastRegionProps,
  ToastQueue,
  type QueuedToast,
  type ToastColor,
  type ToastOptions,
  type ToastPlacement,
  type ToastVariant
} from '@pact-design/core/toast'
import { renderIcon, type IconSlot, type PactIconName } from '../../icons/index.ts'
import { useCoreStore } from '../../internal/index.ts'
import { usePactConfig, usePortalContainer, type PortalContainer } from '../../provider/index.ts'
import { Button } from '../Button/index.ts'

export { ToastQueue, type QueuedToast, type ToastColor, type ToastOptions, type ToastPlacement, type ToastVariant }

export interface ToastIcons {
  neutral?: IconSlot
  info?: IconSlot
  success?: IconSlot
  warning?: IconSlot
  danger?: IconSlot
  close?: IconSlot
}

export interface ToastData {
  title?: ReactNode
  description?: ReactNode
  color?: ToastColor
  variant?: ToastVariant
  icon?: IconSlot
}

const toastColorIconNames: Record<ToastColor, PactIconName> = {
  neutral: 'info',
  info: 'info',
  success: 'success',
  warning: 'warning',
  danger: 'danger'
}

interface ToastRegionContextValue {
  closeToast: (key: string) => void
}

const ToastRegionContext = createContext<ToastRegionContextValue | null>(null)

export interface ToastProps<T extends object = ToastData> extends HTMLAttributes<HTMLDivElement> {
  toast: QueuedToast<T>
  color?: ToastColor
  variant?: ToastVariant
  icon?: IconSlot
  icons?: ToastIcons
  onClose?: () => void
  children?: ReactNode
}

export function Toast<T extends object = ToastData>({
  toast: queuedToast,
  color = 'neutral',
  variant = 'subtle',
  icon,
  icons,
  onClose,
  className,
  children,
  ...props
}: ToastProps<T>) {
  const regionCtx = useContext(ToastRegionContext)
  const { messages } = usePactConfig()
  const colorIconSlot = icon ?? icons?.[color]

  const handleClose = () => {
    onClose?.()
    regionCtx?.closeToast(queuedToast.key)
  }

  return (
    <div
      {...getToastItemProps({ color, variant })}
      className={clsx('pd-toast', className)}
      {...props}
    >
      {renderIcon(colorIconSlot, toastColorIconNames[color], 'pd-toast-icon')}

      <div className="pd-toast-content">
        {children}
      </div>

      <Button
        variant="ghost"
        color="neutral"
        size="xs"
        radius="2xs"
        icon
        aria-label={messages.close}
        className="pd-toast-close"
        onClick={handleClose}
      >
        {renderIcon(icons?.close, 'close', 'pd-toast-close-icon')}
      </Button>
    </div>
  )
}

export interface ToastContentProps extends HTMLAttributes<HTMLDivElement> {
  children?: ReactNode
}

export function ToastContent({ className, children, ...props }: ToastContentProps) {
  return (
    <div className={clsx('pd-toast-content', className)} {...props}>
      {children}
    </div>
  )
}

export interface ToastListProps extends HTMLAttributes<HTMLDivElement> {
  children?: ReactNode
}

export function ToastList({ className, children, ...props }: ToastListProps) {
  return (
    <div className={className} {...props}>
      {children}
    </div>
  )
}

export const toastQueue = new ToastQueue<ToastData>({
  maxVisibleToasts: 5
})

export function toast(content: ToastData | string, options?: ToastOptions) {
  const data: ToastData = typeof content === 'string' ? { description: content } : content
  return toastQueue.add(data, options)
}

toast.info = (title: string, description?: string, options?: ToastOptions) =>
  toastQueue.add({ title, description, color: 'info' }, options)

toast.success = (title: string, description?: string, options?: ToastOptions) =>
  toastQueue.add({ title, description, color: 'success' }, options)

toast.warning = (title: string, description?: string, options?: ToastOptions) =>
  toastQueue.add({ title, description, color: 'warning' }, options)

toast.danger = (title: string, description?: string, options?: ToastOptions) =>
  toastQueue.add({ title, description, color: 'danger' }, options)

export interface ToastRegionProps<T extends object = ToastData>
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  queue?: ToastQueue<T>
  placement?: ToastPlacement
  icons?: ToastIcons
  portalContainer?: PortalContainer
  children?: (renderProps: { toast: QueuedToast<T> }) => ReactElement
}

export function ToastRegion<T extends object = ToastData>({
  queue = toastQueue as unknown as ToastQueue<T>,
  placement = 'bottom-end',
  icons,
  portalContainer,
  className,
  'aria-label': ariaLabel,
  children,
  ...props
}: ToastRegionProps<T>) {
  const state = useCoreStore(queue.store)
  const resolvedPortalContainer = usePortalContainer(portalContainer)

  if (state.visibleToasts.length === 0 || !resolvedPortalContainer) {
    return null
  }

  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      queue.resumeAll()
    }
  }

  const renderToast = children ?? ((renderProps: { toast: QueuedToast<T> }) => {
    const toastData = renderProps.toast.content as unknown as ToastData
    return (
      <Toast
        key={renderProps.toast.key}
        toast={renderProps.toast}
        color={toastData?.color}
        variant={toastData?.variant}
        icon={toastData?.icon}
        icons={icons}
      >
        {toastData?.title && (
          <div className="pd-toast-title">{toastData.title}</div>
        )}
        {toastData?.description && (
          <p className="pd-toast-description">{toastData.description}</p>
        )}
      </Toast>
    )
  })

  return createPortal(
    <ToastRegionContext.Provider value={{ closeToast: (key) => queue.close(key) }}>
      <div
        {...getToastRegionProps({ placement, label: ariaLabel })}
        className={clsx('pd-toast-region', className)}
        onMouseEnter={() => queue.pauseAll()}
        onMouseLeave={() => queue.resumeAll()}
        onFocus={() => queue.pauseAll()}
        onBlur={handleBlur}
        {...props}
      >
        {state.visibleToasts.map((item) => renderToast({ toast: item }))}
      </div>
    </ToastRegionContext.Provider>,
    resolvedPortalContainer
  )
}

export default Toast

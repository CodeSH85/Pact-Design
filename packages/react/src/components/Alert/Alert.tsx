import { forwardRef, useState, type HTMLAttributes, type ReactNode } from 'react'
import { clsx } from 'clsx'
import { renderIcon, type IconSlot, type PactIconName } from '../../icons/index.ts'
import { dataAttrs } from '../../internal/index.ts'
import { usePactConfig } from '../../provider/index.ts'
import { type PactColor, type PactVariant } from '../../utils/index.ts'
import { Button } from '../Button/index.ts'

export type AlertColor = Extract<PactColor, 'info' | 'success' | 'warning' | 'danger'>
export type AlertVariant = Extract<PactVariant, 'subtle' | 'solid' | 'outline'>

export interface AlertIcons {
  info?: IconSlot
  success?: IconSlot
  warning?: IconSlot
  danger?: IconSlot
  close?: IconSlot
}

const alertColorIconNames: Record<AlertColor, PactIconName> = {
  info: 'info',
  success: 'success',
  warning: 'warning',
  danger: 'danger'
}

export interface AlertHeaderProps extends HTMLAttributes<HTMLDivElement> {
  children?: ReactNode
}

export function AlertHeader({ className, children, ...props }: AlertHeaderProps) {
  return (
    <div className={clsx('pd-alert-header', className)} {...props}>
      {children}
    </div>
  )
}

export type AlertTitleElement = 'div' | 'span' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'

export interface AlertTitleProps extends HTMLAttributes<HTMLElement> {
  as?: AlertTitleElement
  children?: ReactNode
}

export function AlertTitle({
  as: Component = 'div',
  className,
  children,
  ...props
}: AlertTitleProps) {
  return (
    <Component className={clsx('pd-alert-title', className)} {...props}>
      {children}
    </Component>
  )
}

export interface AlertDescriptionProps extends HTMLAttributes<HTMLDivElement> {
  children?: ReactNode
}

export function AlertDescription({ className, children, ...props }: AlertDescriptionProps) {
  return (
    <div className={clsx('pd-alert-description', className)} {...props}>
      {children}
    </div>
  )
}

export interface AlertActionsProps extends HTMLAttributes<HTMLDivElement> {
  children?: ReactNode
}

export function AlertActions({ className, children, ...props }: AlertActionsProps) {
  return (
    <div className={clsx('pd-alert-actions', className)} {...props}>
      {children}
    </div>
  )
}

export interface AlertProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'color'> {
  color?: AlertColor
  variant?: AlertVariant
  title?: ReactNode
  header?: ReactNode
  action?: ReactNode
  icon?: IconSlot
  icons?: AlertIcons
  closable?: boolean
  isOpen?: boolean
  defaultOpen?: boolean
  onClose?: () => void
  onOpenChange?: (isOpen: boolean) => void
  closeLabel?: string
  children?: ReactNode
}

export const Alert = forwardRef<HTMLDivElement, AlertProps>(function Alert(
  {
    color = 'info',
    variant = 'subtle',
    title,
    header,
    action,
    icon,
    icons,
    closable = false,
    isOpen,
    defaultOpen = true,
    onClose,
    onOpenChange,
    closeLabel,
    role,
    className,
    children,
    ...props
  },
  ref
) {
  const { messages } = usePactConfig()
  const resolvedCloseLabel = closeLabel ?? messages.close
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen)
  const isControlled = isOpen !== undefined
  const visible = isControlled ? isOpen : uncontrolledOpen

  if (!visible) {
    return null
  }

  const resolvedRole = role ?? (color === 'warning' || color === 'danger' ? 'alert' : 'status')
  const iconSlot = icon !== undefined ? icon : icons?.[color]
  const renderedIcon = renderIcon(iconSlot, alertColorIconNames[color], 'pd-alert-icon')

  const hasHeader = header !== undefined && header !== null && header !== false
  const hasTitle = !hasHeader && title !== undefined && title !== null && title !== false
  const hasChildren = children !== undefined && children !== null && children !== false
  const hasAction = action !== undefined && action !== null && action !== false
  const wrapPlainChildren = !hasHeader && !hasTitle && (typeof children === 'string' || typeof children === 'number')

  const handleClose = () => {
    if (!isControlled) {
      setUncontrolledOpen(false)
    }
    onOpenChange?.(false)
    onClose?.()
  }

  return (
    <div
      ref={ref}
      role={resolvedRole}
      {...dataAttrs({ color, variant })}
      className={clsx('pd-alert', className)}
      {...props}
    >
      {renderedIcon}

      <div className="pd-alert-content">
        {hasHeader && <AlertHeader>{header}</AlertHeader>}
        {hasTitle && <AlertTitle>{title}</AlertTitle>}
        {hasChildren && (
          hasHeader || hasTitle || wrapPlainChildren
            ? <AlertDescription>{children}</AlertDescription>
            : children
        )}
        {hasAction && <AlertActions>{action}</AlertActions>}
      </div>

      {closable && (
        <Button
          variant="ghost"
          color="neutral"
          size="xs"
          radius="2xs"
          icon
          aria-label={resolvedCloseLabel}
          className="pd-alert-close"
          onClick={handleClose}
        >
          {renderIcon(icons?.close, 'close', 'pd-alert-close-icon')}
        </Button>
      )}
    </div>
  )
})

export default Alert

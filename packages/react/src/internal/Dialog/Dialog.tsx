import { type ReactNode } from 'react'
import { clsx } from 'clsx'
import {
  Dialog as AriaDialog,
  type DialogProps as AriaDialogProps,
  DialogTrigger as AriaDialogTrigger,
  type DialogTriggerProps as AriaDialogTriggerProps,
  Heading as AriaHeading,
  type HeadingProps as AriaHeadingProps
} from 'react-aria-components'
import {
  type ButtonColor,
  type ButtonRadius,
  type ButtonSize,
  type ButtonVariant
} from '../../components/Button/index.ts'
import { renderIcon, type IconSlot } from '../../icons/index.ts'
import { RacSlotButton, wrapRacTriggerChildren, type RacSlotButtonProps } from '../racCompat.tsx'
import { pdClass } from '../style.ts'

export type DialogProps = AriaDialogProps

export function Dialog({ className, children, ...props }: DialogProps) {
  return (
    <AriaDialog
      className={clsx('pd-dialog', className)}
      {...props}
    >
      {children}
    </AriaDialog>
  )
}

export function DialogTrigger({ children, ...props }: AriaDialogTriggerProps) {
  return (
    <AriaDialogTrigger {...props}>
      {wrapRacTriggerChildren(children, 'pressable')}
    </AriaDialogTrigger>
  )
}
export type DialogTriggerProps = AriaDialogTriggerProps

export interface DialogIcons {
  close?: IconSlot
}

export interface DialogCloseButtonProps
  extends Omit<RacSlotButtonProps, 'variant' | 'color' | 'size' | 'radius' | 'icon'> {
  variant?: ButtonVariant
  color?: ButtonColor
  size?: ButtonSize
  radius?: ButtonRadius
  icon?: boolean
  icons?: DialogIcons
}

export function DialogCloseButton({
  'aria-label': ariaLabel = 'Close',
  variant = 'ghost',
  color = 'neutral',
  size = 'xs',
  radius = 'xs',
  icon = true,
  icons,
  className,
  children,
  ...props
}: DialogCloseButtonProps) {
  return (
    <RacSlotButton
      slot="close"
      variant={variant}
      color={color}
      size={size}
      radius={radius}
      icon={icon}
      aria-label={ariaLabel}
      className={pdClass(className, 'pd-dialog-close')}
      {...props}
    >
      {children ?? renderIcon(icons?.close, 'close', 'pd-dialog-close-icon')}
    </RacSlotButton>
  )
}

export interface DialogHeaderProps extends Omit<AriaHeadingProps, 'title'> {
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
  return (
    <div className={clsx('pd-dialog-header', className)}>
      <div className="pd-dialog-header-content">
        {title && (
          <AriaHeading slot="title" className="pd-dialog-title" {...props}>
            {title}
          </AriaHeading>
        )}
        {description && (
          <p className="pd-dialog-description">{description}</p>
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

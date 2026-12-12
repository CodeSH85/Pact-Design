import { type ReactNode } from 'react'
import { clsx } from 'clsx'
import { renderIcon, type IconSlot } from '../icons/index.ts'
import { type ResolvedClearable } from '../utils/index.ts'
import {
  FieldButton,
  FieldDescription,
  FieldError,
  Label
} from '../components/Field/index.ts'

export interface FieldChromeProps {
  label?: ReactNode
  description?: ReactNode
  errorMessage?: ReactNode
  children: ReactNode
  afterError?: ReactNode
}

export function FieldChrome({
  label,
  description,
  errorMessage,
  children,
  afterError
}: FieldChromeProps) {
  return (
    <>
      {label && <Label>{label}</Label>}
      {children}
      {description && <FieldDescription>{description}</FieldDescription>}
      <FieldError>{errorMessage}</FieldError>
      {afterError}
    </>
  )
}

export interface FieldClearButtonProps {
  clearable: ResolvedClearable
  fallbackIcon?: IconSlot
  className?: string
  onClick?: () => void
}

export function FieldClearButton({
  clearable,
  fallbackIcon,
  className,
  onClick
}: FieldClearButtonProps) {
  return (
    <FieldButton
      className={clsx('pd-field-clear', className)}
      aria-label={clearable.label}
      onClick={onClick}
    >
      {renderIcon(clearable.icon ?? fallbackIcon, 'clear', 'pd-field-icon')}
    </FieldButton>
  )
}

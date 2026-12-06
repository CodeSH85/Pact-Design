import { type HTMLAttributes, type ReactNode } from 'react'

export type StatusPillTone = 'default' | 'primary' | 'secondary' | 'info' | 'success' | 'warning' | 'danger'
export type StatusPillVariant = 'subtle' | 'solid' | 'outline'
export type StatusPillSize = 'xs' | 'sm' | 'md'

export interface StatusPillProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: StatusPillTone
  variant?: StatusPillVariant
  size?: StatusPillSize
  children?: ReactNode
}

const TONE_CLASSES: Record<StatusPillVariant, Record<StatusPillTone, string>> = {
  subtle: {
    default: 'bg-layer-1 text-fg-muted border-default',
    primary: 'bg-primary-subtle text-on-primary-subtle border-primary-border',
    secondary: 'bg-secondary-subtle text-on-secondary-subtle border-secondary-border',
    info: 'bg-info-subtle text-on-info-subtle border-info-border',
    success: 'bg-success-subtle text-on-success-subtle border-success-border',
    warning: 'bg-warning-subtle text-on-warning-subtle border-warning-border',
    danger: 'bg-danger-subtle text-on-danger-subtle border-danger-border'
  },
  solid: {
    default: 'bg-neutral text-on-neutral border-transparent',
    primary: 'bg-primary text-on-primary border-transparent',
    secondary: 'bg-secondary text-on-secondary border-transparent',
    info: 'bg-info text-on-info border-transparent',
    success: 'bg-success text-on-success border-transparent',
    warning: 'bg-warning text-on-warning border-transparent',
    danger: 'bg-danger text-on-danger border-transparent'
  },
  outline: {
    default: 'bg-transparent text-fg border-default',
    primary: 'bg-transparent text-primary-text border-primary-border',
    secondary: 'bg-transparent text-secondary-text border-secondary-border',
    info: 'bg-transparent text-info-text border-info-border',
    success: 'bg-transparent text-success-text border-success-border',
    warning: 'bg-transparent text-warning-text border-warning-border',
    danger: 'bg-transparent text-danger-text border-danger-border'
  }
}

const SIZE_CLASSES: Record<StatusPillSize, string> = {
  xs: 'px-2xs py-3xs gap-3xs text-caption-sm',
  sm: 'px-xs py-3xs gap-2xs text-caption-md',
  md: 'px-sm py-2xs gap-xs text-label-xs'
}

export function StatusPill({
  tone = 'default',
  variant = 'subtle',
  size = 'sm',
  className = '',
  children,
  ...props
}: StatusPillProps) {
  return (
    <span
      className={`inline-flex items-center justify-center shrink-0 whitespace-nowrap select-none rounded-2xs border-sm [&_svg]:w-icon-xs [&_svg]:h-icon-xs [&_svg]:shrink-0 ${TONE_CLASSES[variant][tone]} ${SIZE_CLASSES[size]} ${className}`.trim()}
      {...props}
    >
      {children}
    </span>
  )
}

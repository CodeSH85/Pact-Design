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
    default: 'bg-neutral-subtle text-fg-neutral-strong border-neutral-subtle',
    primary: 'bg-primary-subtle text-fg-primary-strong border-primary-subtle',
    secondary: 'bg-secondary-subtle text-fg-secondary-strong border-secondary-subtle',
    info: 'bg-info-subtle text-fg-info-strong border-info-subtle',
    success: 'bg-success-subtle text-fg-success-strong border-success-subtle',
    warning: 'bg-warning-subtle text-fg-warning-strong border-warning-subtle',
    danger: 'bg-danger-subtle text-fg-danger-strong border-danger-subtle'
  },
  solid: {
    default: 'bg-neutral-solid text-fg-on-solid border-transparent',
    primary: 'bg-primary-solid text-fg-on-solid border-transparent',
    secondary: 'bg-secondary-solid text-fg-on-solid border-transparent',
    info: 'bg-info-solid text-fg-on-solid border-transparent',
    success: 'bg-success-solid text-fg-on-solid border-transparent',
    warning: 'bg-warning-solid text-fg-on-solid border-transparent',
    danger: 'bg-danger-solid text-fg-on-solid border-transparent'
  },
  outline: {
    default: 'bg-transparent text-fg-neutral border-neutral-subtle',
    primary: 'bg-transparent text-fg-primary border-primary-subtle',
    secondary: 'bg-transparent text-fg-secondary border-secondary-subtle',
    info: 'bg-transparent text-fg-info border-info-subtle',
    success: 'bg-transparent text-fg-success border-success-subtle',
    warning: 'bg-transparent text-fg-warning border-warning-subtle',
    danger: 'bg-transparent text-fg-danger border-danger-subtle'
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

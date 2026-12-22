import type { ReactNode } from 'react'

export type StatusTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral'

const DOT_CLASS: Record<StatusTone, string> = {
  success: 'bg-success-solid',
  warning: 'bg-warning-solid',
  danger: 'bg-danger-solid',
  info: 'bg-info-solid',
  neutral: 'bg-neutral-solid'
}

const TEXT_CLASS: Record<StatusTone, string> = {
  success: 'text-fg-success',
  warning: 'text-fg-warning',
  danger: 'text-fg-danger',
  info: 'text-fg-info',
  neutral: 'text-fg-subtle'
}

export function StatusDot({ tone, className = '' }: { tone: StatusTone; className?: string }) {
  return <span aria-hidden="true" className={`inline-block w-1.5 h-1.5 rounded-full shrink-0 ${DOT_CLASS[tone]} ${className}`} />
}

export function StatusText({ tone, children }: { tone: StatusTone; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2xs text-caption-md text-fg whitespace-nowrap">
      <StatusDot tone={tone} />
      {children}
    </span>
  )
}

export function toneTextClass(tone: StatusTone) {
  return TEXT_CLASS[tone]
}

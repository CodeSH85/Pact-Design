import { dataAttrs } from '../../kernel/dom.ts'

export type BreadcrumbsSize = 'sm' | 'md' | 'lg'

export interface BreadcrumbsNavOptions {
  label?: string
}

export interface BreadcrumbsListOptions {
  size?: BreadcrumbsSize
}

export interface BreadcrumbLinkOptions {
  href?: string
  current?: boolean
  disabled?: boolean
}

export function getBreadcrumbsNavProps(options: BreadcrumbsNavOptions = {}) {
  return {
    'aria-label': options.label ?? 'Breadcrumb'
  }
}

export function getBreadcrumbsListProps(options: BreadcrumbsListOptions = {}) {
  return dataAttrs({
    size: options.size ?? 'md'
  })
}

export function getBreadcrumbLinkProps(options: BreadcrumbLinkOptions = {}) {
  const isCurrent = Boolean(options.current)
  const isDisabled = Boolean(options.disabled)
  const isInteractive = !isCurrent && !isDisabled

  return {
    href: isInteractive ? options.href : undefined,
    role: !isInteractive || !options.href ? ('link' as const) : undefined,
    'aria-current': isCurrent ? ('page' as const) : undefined,
    'aria-disabled': isDisabled ? ('true' as const) : undefined,
    tabIndex: isCurrent || isDisabled ? -1 : options.href ? undefined : 0
  }
}

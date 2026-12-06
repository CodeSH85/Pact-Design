import { type ComponentPropsWithoutRef, type ReactNode, useState } from 'react'
import { clsx } from 'clsx'
import { renderIcon, type IconSlot } from '../../icons/index.ts'
import { dataAttrs } from '../../internal/index.ts'
import { resolveDisabled, type DisableableProps } from '../../utils/index.ts'
import { Button, type ButtonSize } from '../Button/index.ts'
import { clampPage, getPaginationRange } from './range.ts'

export type PaginationSize = Extract<ButtonSize, 'xs' | 'sm' | 'md' | 'lg'>
export type PaginationVariant = 'default' | 'compact'

export interface PaginationIcons {
  previous?: IconSlot
  next?: IconSlot
  first?: IconSlot
  last?: IconSlot
  ellipsis?: IconSlot
}

export interface PaginationLabels {
  nav?: string
  previous?: string
  next?: string
  first?: string
  last?: string
  page?: (page: number) => string
  compactStatus?: (page: number, total: number) => ReactNode
}

export interface PaginationProps
  extends Omit<ComponentPropsWithoutRef<'nav'>, 'onChange'>,
  DisableableProps {
  /** Total number of pages (clamped to >= 1). */
  total: number
  /** Controlled current page (1-indexed). */
  page?: number
  /** Initial page when uncontrolled (1-indexed). */
  defaultPage?: number
  /** Called when the user selects a new page. */
  onChange?: (page: number) => void
  /** Number of sibling pages shown on each side of the current page. */
  siblingCount?: number
  /** Number of boundary pages always shown at the start and end. */
  boundaryCount?: number
  /** Visual density matching Pact Design button sizes. */
  size?: PaginationSize
  /** Display numbered pages (`default`) or a compact `page / total` readout (`compact`). */
  variant?: PaginationVariant
  /** Show first-page and last-page jump buttons. */
  showFirstLast?: boolean
  /** When provided, renders page controls as anchor links via Pact Button. */
  getPageHref?: (page: number) => string
  /** Custom icon slots for navigation arrows and ellipsis. */
  icons?: PaginationIcons
  /** Accessible label overrides for localization. */
  labels?: PaginationLabels
}

const DEFAULT_LABELS: Required<PaginationLabels> = {
  nav: 'Pagination',
  previous: 'Previous page',
  next: 'Next page',
  first: 'First page',
  last: 'Last page',
  page: (page) => `Page ${page}`,
  compactStatus: (page, total) => `${page} / ${total}`
}

export function Pagination({
  total,
  page,
  defaultPage = 1,
  onChange,
  siblingCount = 1,
  boundaryCount = 1,
  size = 'sm',
  variant = 'default',
  showFirstLast = false,
  getPageHref,
  icons,
  labels,
  disabled,
  isDisabled,
  className,
  'aria-label': ariaLabel,
  ...props
}: PaginationProps) {
  const totalPages = Number.isFinite(total) ? Math.max(1, Math.floor(total)) : 1
  const isControlled = page !== undefined
  const [internalPage, setInternalPage] = useState(() => clampPage(defaultPage, totalPages))
  const currentPage = clampPage(isControlled ? page : internalPage, totalPages)
  const resolvedDisabled = resolveDisabled({ disabled, isDisabled }) ?? false

  const resolvedLabels = {
    nav: labels?.nav ?? DEFAULT_LABELS.nav,
    previous: labels?.previous ?? DEFAULT_LABELS.previous,
    next: labels?.next ?? DEFAULT_LABELS.next,
    first: labels?.first ?? DEFAULT_LABELS.first,
    last: labels?.last ?? DEFAULT_LABELS.last,
    page: labels?.page ?? DEFAULT_LABELS.page,
    compactStatus: labels?.compactStatus ?? DEFAULT_LABELS.compactStatus
  }

  const goToPage = (target: number) => {
    if (resolvedDisabled) return
    const next = clampPage(target, totalPages)
    if (next === currentPage) return
    if (!isControlled) {
      setInternalPage(next)
    }
    onChange?.(next)
  }

  const isFirst = currentPage <= 1
  const isLast = currentPage >= totalPages
  const rangeItems = variant === 'default'
    ? getPaginationRange({ page: currentPage, total: totalPages, siblingCount, boundaryCount })
    : []

  const renderControlButton = ({
    targetPage,
    controlDisabled,
    label,
    isCurrent = false,
    iconOnly = false,
    children
  }: {
    targetPage: number
    controlDisabled: boolean
    label: string
    isCurrent?: boolean
    iconOnly?: boolean
    children: ReactNode
  }) => {
    const href = !controlDisabled && !isCurrent && getPageHref ? getPageHref(targetPage) : undefined
    const sharedProps = {
      variant: isCurrent ? ('solid' as const) : ('ghost' as const),
      color: isCurrent ? ('primary' as const) : ('neutral' as const),
      size,
      icon: iconOnly,
      isDisabled: controlDisabled,
      'aria-label': label,
      'aria-current': isCurrent ? ('page' as const) : undefined,
      ...dataAttrs({ current: isCurrent }),
      className: 'pd-pagination-button',
      onPress: () => goToPage(targetPage)
    }

    if (href !== undefined) {
      return (
        <Button {...sharedProps} href={href}>
          {children}
        </Button>
      )
    }

    return (
      <Button {...sharedProps}>
        {children}
      </Button>
    )
  }

  return (
    <nav
      aria-label={ariaLabel ?? resolvedLabels.nav}
      {...dataAttrs({ size, variant, disabled: resolvedDisabled })}
      className={clsx('pd-pagination', className)}
      {...props}
    >
      <ul className="pd-pagination-list">
        {showFirstLast && (
          <li className="pd-pagination-item">
            {renderControlButton({
              targetPage: 1,
              controlDisabled: resolvedDisabled || isFirst,
              label: resolvedLabels.first,
              iconOnly: true,
              children: renderIcon(icons?.first, 'chevronsLeft', 'pd-pagination-icon')
            })}
          </li>
        )}

        <li className="pd-pagination-item">
          {renderControlButton({
            targetPage: currentPage - 1,
            controlDisabled: resolvedDisabled || isFirst,
            label: resolvedLabels.previous,
            iconOnly: true,
            children: renderIcon(icons?.previous, 'chevronLeft', 'pd-pagination-icon')
          })}
        </li>

        {variant === 'compact'
          ? (
            <li className="pd-pagination-item">
              <span className="pd-pagination-compact-status" aria-live="polite">
                {resolvedLabels.compactStatus(currentPage, totalPages)}
              </span>
            </li>
          )
          : rangeItems.map((item) => {
            if (item.type === 'ellipsis') {
              return (
                <li key={item.key} className="pd-pagination-item">
                  <span className="pd-pagination-ellipsis" aria-hidden="true">
                    {renderIcon(icons?.ellipsis, 'moreHorizontal', 'pd-pagination-ellipsis-icon')}
                  </span>
                </li>
              )
            }

            const isCurrent = item.value === currentPage
            return (
              <li key={item.value} className="pd-pagination-item">
                {renderControlButton({
                  targetPage: item.value,
                  controlDisabled: resolvedDisabled,
                  label: resolvedLabels.page(item.value),
                  isCurrent,
                  children: item.value
                })}
              </li>
            )
          })}

        <li className="pd-pagination-item">
          {renderControlButton({
            targetPage: currentPage + 1,
            controlDisabled: resolvedDisabled || isLast,
            label: resolvedLabels.next,
            iconOnly: true,
            children: renderIcon(icons?.next, 'chevronRight', 'pd-pagination-icon')
          })}
        </li>

        {showFirstLast && (
          <li className="pd-pagination-item">
            {renderControlButton({
              targetPage: totalPages,
              controlDisabled: resolvedDisabled || isLast,
              label: resolvedLabels.last,
              iconOnly: true,
              children: renderIcon(icons?.last, 'chevronsRight', 'pd-pagination-icon')
            })}
          </li>
        )}
      </ul>
    </nav>
  )
}

export default Pagination

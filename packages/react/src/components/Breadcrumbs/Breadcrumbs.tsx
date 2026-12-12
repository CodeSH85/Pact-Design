import {
  Children,
  createContext,
  isValidElement,
  useContext,
  type AnchorHTMLAttributes,
  type HTMLAttributes,
  type LiHTMLAttributes,
  type MouseEvent,
  type ReactNode
} from 'react'
import { clsx } from 'clsx'
import {
  getBreadcrumbLinkProps,
  getBreadcrumbsListProps,
  getBreadcrumbsNavProps,
  type BreadcrumbsSize
} from '@pact-design/core/breadcrumbs'
import { renderIcon, type IconSlot } from '../../icons/index.ts'

export type { BreadcrumbsSize }

export interface BreadcrumbsIcons {
  separator?: IconSlot
}

interface BreadcrumbsContextValue {
  disabled: boolean
  onItemClick?: (id: string) => void
}

const BreadcrumbsContext = createContext<BreadcrumbsContextValue>({
  disabled: false
})

interface BreadcrumbItemContextValue {
  id?: string
  current: boolean
}

const BreadcrumbItemContext = createContext<BreadcrumbItemContextValue>({
  current: false
})

export interface BreadcrumbSeparatorProps {
  icons?: BreadcrumbsIcons
  className?: string
  children?: ReactNode
}

export function BreadcrumbSeparator({ icons, className, children }: BreadcrumbSeparatorProps) {
  return (
    <span
      className={clsx('pd-breadcrumb-separator', className)}
      aria-hidden="true"
    >
      {children ?? renderIcon(icons?.separator, 'chevronRight', 'pd-breadcrumb-separator-icon')}
    </span>
  )
}

export interface BreadcrumbLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  current?: boolean
  disabled?: boolean
  children?: ReactNode
}

export function BreadcrumbLink({
  href,
  current,
  disabled,
  className,
  onClick,
  children,
  ...props
}: BreadcrumbLinkProps) {
  const listContext = useContext(BreadcrumbsContext)
  const itemContext = useContext(BreadcrumbItemContext)
  const resolvedCurrent = current ?? itemContext.current
  const resolvedDisabled = (disabled ?? listContext.disabled) && !resolvedCurrent

  const coreProps = getBreadcrumbLinkProps({
    href,
    current: resolvedCurrent,
    disabled: resolvedDisabled
  })

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (resolvedCurrent || resolvedDisabled) {
      event.preventDefault()
      return
    }
    onClick?.(event)
    if (!event.defaultPrevented && itemContext.id !== undefined) {
      listContext.onItemClick?.(itemContext.id)
    }
  }

  return (
    <a
      {...coreProps}
      className={clsx('pd-reset', 'pd-breadcrumb-link', className)}
      onClick={handleClick}
      {...props}
    >
      {children}
    </a>
  )
}

export interface BreadcrumbProps extends LiHTMLAttributes<HTMLLIElement> {
  id?: string
  current?: boolean
  separator?: IconSlot | boolean
  icons?: BreadcrumbsIcons
  children?: ReactNode
}

export function Breadcrumb({
  id,
  current = false,
  separator = true,
  icons,
  className,
  children,
  ...props
}: BreadcrumbProps) {
  const inherited = useContext(BreadcrumbItemContext)
  const resolvedCurrent = current || inherited.current
  const resolvedId = id ?? inherited.id

  return (
    <BreadcrumbItemContext.Provider value={{ id: resolvedId, current: resolvedCurrent }}>
      <li className={clsx('pd-breadcrumb', className)} {...props}>
        {children}
        {separator && !resolvedCurrent && (
          typeof separator === 'boolean'
            ? <BreadcrumbSeparator icons={icons} />
            : <BreadcrumbSeparator icons={{ separator }} />
        )}
      </li>
    </BreadcrumbItemContext.Provider>
  )
}

export interface BreadcrumbItemData {
  id?: string
  label: ReactNode
  href?: string
  disabled?: boolean
}

export interface BreadcrumbsProps extends HTMLAttributes<HTMLElement> {
  size?: BreadcrumbsSize
  items?: BreadcrumbItemData[]
  separator?: IconSlot | boolean
  icons?: BreadcrumbsIcons
  disabled?: boolean
  onItemClick?: (id: string) => void
  children?: ReactNode
}

export function Breadcrumbs({
  size = 'md',
  items,
  separator = true,
  icons,
  disabled = false,
  onItemClick,
  className,
  'aria-label': ariaLabel,
  children,
  ...props
}: BreadcrumbsProps) {
  const navProps = getBreadcrumbsNavProps({ label: ariaLabel })
  const listProps = getBreadcrumbsListProps({ size })

  let content: ReactNode
  if (items) {
    content = items.map((item, idx) => {
      const isLast = idx === items.length - 1
      const itemId = item.id ?? String(idx)
      return (
        <Breadcrumb
          key={itemId}
          id={itemId}
          current={isLast}
          separator={separator}
          icons={icons}
        >
          <BreadcrumbLink href={item.href} disabled={item.disabled}>
            {item.label}
          </BreadcrumbLink>
        </Breadcrumb>
      )
    })
  } else {
    const childArray = Children.toArray(children)
    const lastIndex = childArray.length - 1
    content = childArray.map((child, idx) => {
      if (!isValidElement(child)) return child
      return (
        <BreadcrumbItemContext.Provider
          key={child.key ?? idx}
          value={{ current: idx === lastIndex }}
        >
          {child}
        </BreadcrumbItemContext.Provider>
      )
    })
  }

  return (
    <BreadcrumbsContext.Provider value={{ disabled, onItemClick }}>
      <nav {...navProps} {...props}>
        <ol {...listProps} className={clsx('pd-breadcrumbs', className)}>
          {content}
        </ol>
      </nav>
    </BreadcrumbsContext.Provider>
  )
}

export default Breadcrumbs

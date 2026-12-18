import { Link, useRouterState, type LinkProps } from '@tanstack/react-router'
import { getDocSiblings, type NavItem } from '../../config/navigation'
import { RiArrowLeftLine, RiArrowRightLine } from '@remixicon/react'

export interface DocFooterProps {
  currentId?: string
}

type Direction = 'prev' | 'next'

const LINK_BASE_CLASS =
  'flex flex-col gap-2xs p-sm sm:p-md border border-default rounded-xs hover:border-strong hover:bg-layer-1-hover transition-colors group cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-focus focus-visible:outline-offset-2'

const EYEBROW_BASE_CLASS =
  'flex items-center gap-xs text-caption-sm text-fg-subtle group-hover:text-fg-primary transition-colors'

const DIRECTION_CONFIG: Record<Direction, {
  linkClass: string
  eyebrowClass: string
}> = {
  prev: {
    linkClass: LINK_BASE_CLASS,
    eyebrowClass: EYEBROW_BASE_CLASS
  },
  next: {
    linkClass: `${LINK_BASE_CLASS} sm:text-right sm:col-start-2`,
    eyebrowClass: `${EYEBROW_BASE_CLASS} sm:justify-end`
  }
}

function getLinkTarget(item: NavItem): Pick<LinkProps, 'to' | 'params'> {
  return item.params ? { to: item.to, params: item.params } : { to: item.to }
}

function FooterNavLink({ item, direction }: { item: NavItem; direction: Direction }) {
  const { linkClass, eyebrowClass } = DIRECTION_CONFIG[direction]

  return (
    <Link {...getLinkTarget(item)} className={linkClass}>
      <span className={eyebrowClass}>
        {direction === 'prev' && <span aria-hidden="true" className="flex items-center"><RiArrowLeftLine className="h-xs w-xs" /></span>}
        <span className="text-label-md font-medium text-fg group-hover:text-fg-primary transition-colors">
          {item.title || item.label}
        </span>
        {direction === 'next' && <span aria-hidden="true" className="flex items-center"><RiArrowRightLine className="h-xs w-xs" /></span>}
      </span>
    </Link>
  )
}

export function DocFooter({ currentId }: DocFooterProps) {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const { prev, next } = getDocSiblings(currentId || pathname)

  if (!prev && !next) {
    return null
  }

  return (
    <footer className="mt-auto mb-lg pt-lg sm:pt-xl border-t border-default">
      <nav aria-label="上下頁導覽" className="grid grid-cols-1 sm:grid-cols-2 gap-sm sm:gap-md">
        {prev && <FooterNavLink item={prev} direction="prev" />}
        {next && <FooterNavLink item={next} direction="next" />}
      </nav>
    </footer>
  )
}

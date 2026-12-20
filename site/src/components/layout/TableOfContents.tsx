import { useCallback, useEffect, useState } from 'react'
import { useRouterState } from '@tanstack/react-router'
import { Disclosure } from '@pact-design/react'

export type TocHeadingLevel = 1 | 2 | 3 | 4 | 5

export interface TocHeading {
  id: string
  text: string
  level: TocHeadingLevel
}

const HEADING_SELECTOR =
  'h2[data-doc-heading], h3[data-doc-heading], h4[data-doc-heading], h5[data-doc-heading]'

const TOC_INDENT_CLASS: Record<TocHeadingLevel, string> = {
  1: 'pl-md',
  2: 'pl-md',
  3: 'pl-xl',
  4: 'pl-3xl',
  5: 'pl-4xl'
}

function parseHeadingLevel(tagName: string): TocHeadingLevel {
  switch (tagName.toUpperCase()) {
    case 'H2':
      return 2
    case 'H3':
      return 3
    case 'H4':
      return 4
    case 'H5':
      return 5
    default:
      return 2
  }
}

export interface DocHeadingsState {
  headings: TocHeading[]
  activeId: string
  onNavigate: (id: string) => void
}

function slugify(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^\p{L}\p{N}\-_]/gu, '')
}

export function useDocHeadings(pageTitle = '總覽', contentKey = ''): DocHeadingsState {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const routerHash = useRouterState({ select: (s) => s.location.hash })
  const [headings, setHeadings] = useState<TocHeading[]>([])
  const [activeId, setActiveId] = useState<string>('page-overview')

  // Scan headings from the article on mount or when route changes
  useEffect(() => {
    const timer = setTimeout(() => {
      const article = document.querySelector('article')
      if (!article) return

      const elements = Array.from(article.querySelectorAll(HEADING_SELECTOR)).filter(
        (el) => !el.closest('[data-component-preview]')
      )
      const seen = new Map<string, number>()
      const extracted: TocHeading[] = elements.map((el, index) => {
        const rawText = (el.textContent ?? '').trim()
        if (!el.id) {
          const baseId = slugify(rawText) || `section-${index + 1}`
          const count = seen.get(baseId) ?? 0
          seen.set(baseId, count + 1)
          el.id = count === 0 ? baseId : `${baseId}-${count + 1}`
        }
        return {
          id: el.id,
          text: rawText,
          level: parseHeadingLevel(el.tagName)
        }
      })

      const allItems: TocHeading[] = [
        { id: 'page-overview', text: pageTitle, level: 1 },
        ...extracted
      ]

      setHeadings(allItems)

      const rawHash = (routerHash || window.location.hash).replace(/^#/, '')
      if (rawHash) {
        let targetId = rawHash
        try {
          targetId = decodeURIComponent(rawHash)
        } catch {
          // Keep raw hash if malformed
        }
        const targetEl = document.getElementById(targetId)
        if (targetEl) {
          targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' })
          setActiveId(targetId)
          return
        }
      }

      setActiveId('page-overview')
    }, 60)

    return () => clearTimeout(timer)
  }, [pathname, routerHash, pageTitle, contentKey])

  // Track active heading as user scrolls inside <main>
  useEffect(() => {
    if (headings.length === 0) return

    const main = document.querySelector('main')
    if (!main) return

    const handleScroll = () => {
      if (main.scrollTop < 60) {
        setActiveId('page-overview')
        return
      }

      const mainRect = main.getBoundingClientRect()
      let currentActive = 'page-overview'

      for (const item of headings) {
        if (item.id === 'page-overview') continue
        const el = document.getElementById(item.id)
        if (!el) continue

        const rect = el.getBoundingClientRect()
        // If heading has passed 120px below top of main viewport
        if (rect.top - mainRect.top <= 120) {
          currentActive = item.id
        } else {
          break
        }
      }

      setActiveId(currentActive)
    }

    main.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll()

    return () => main.removeEventListener('scroll', handleScroll)
  }, [headings])

  const onNavigate = useCallback((id: string) => {
    const main = document.querySelector('main')
    if (id === 'page-overview') {
      main?.scrollTo({ top: 0, behavior: 'smooth' })
      setActiveId('page-overview')
      window.history.replaceState(null, '', pathname)
      return
    }

    const el = document.getElementById(id)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
      setActiveId(id)
      window.history.replaceState(null, '', `#${id}`)
    }
  }, [pathname])

  return { headings, activeId, onNavigate }
}

export interface TableOfContentsProps {
  headings: TocHeading[]
  activeId: string
  onNavigate: (id: string) => void
}

function TocLinks({
  headings,
  activeId,
  onSelect,
  itemPaddingY
}: {
  headings: TocHeading[]
  activeId: string
  onSelect: (id: string) => void
  itemPaddingY: string
}) {
  return (
    <>
      {headings.map((item) => {
        const isActive = activeId === item.id
        const indentClass = TOC_INDENT_CLASS[item.level]
        return (
          <a
            key={item.id}
            href={`#${item.id}`}
            onClick={(e) => {
              e.preventDefault()
              onSelect(item.id)
            }}
            className={`${itemPaddingY} ${indentClass} pr-xs text-label-sm transition-colors block text-left -ml-1px border-l-2 cursor-pointer ${
              isActive
                ? 'border-primary-strong text-fg font-medium'
                : 'border-transparent text-fg-subtle hover:text-fg'
            }`}
          >
            {item.text}
          </a>
        )
      })}
    </>
  )
}

/**
 * Sticky right-hand table of contents for wide desktop viewports (`xl+`).
 */
export function TableOfContents({ headings, activeId, onNavigate }: TableOfContentsProps) {
  if (headings.length <= 1) {
    return null
  }

  return (
    <aside
      aria-label="本頁目錄"
      className="hidden xl:block w-52 2xl:w-56 shrink-0 sticky top-md self-start max-h-[calc(100dvh-6rem)] overflow-y-auto"
    >
      <nav className="flex flex-col border-l border-default">
        <TocLinks
          headings={headings}
          activeId={activeId}
          onSelect={onNavigate}
          itemPaddingY="py-xs"
        />
      </nav>
    </aside>
  )
}

/**
 * Sticky collapsible table of contents bar for mobile, tablet, and small laptops (`< xl`).
 */
export function MobileTableOfContents({ headings, activeId, onNavigate }: TableOfContentsProps) {
  const [expanded, setExpanded] = useState(false)

  if (headings.length <= 1) {
    return null
  }

  const activeText = headings.find((item) => item.id === activeId)?.text ?? headings[0].text

  return (
    <div className="xl:hidden sticky top-0 z-sticky -mt-md -mx-md px-md sm:-mx-lg sm:px-lg lg:-mx-xl lg:px-xl bg-base/95 backdrop-blur-xs border-b border-default">
      <Disclosure
        variant="ghost"
        open={expanded}
        onOpenChange={setExpanded}
        className="[&_.pd-disclosure-trigger]:px-0 [&_.pd-disclosure-trigger>span]:min-w-0 [&_.pd-disclosure-trigger>span]:flex-1"
        title={(
          <span className="flex items-center gap-xs min-w-0">
            <span className="text-label-xs font-semibold text-fg-subtle shrink-0">本頁目錄</span>
            <span className="text-fg-subtle shrink-0" aria-hidden="true">·</span>
            <span className="text-label-sm font-medium text-fg truncate">{activeText}</span>
          </span>
        )}
        panelProps={{ className: 'p-0 pb-xs' }}
      >
        <nav aria-label="本頁目錄" className="flex flex-col max-h-64 overflow-y-auto border-l border-default ml-2xs">
          <TocLinks
            headings={headings}
            activeId={activeId}
            onSelect={(id) => {
              setExpanded(false)
              onNavigate(id)
            }}
            itemPaddingY="py-2xs"
          />
        </nav>
      </Disclosure>
    </div>
  )
}

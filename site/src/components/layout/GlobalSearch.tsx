import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useRouterState } from '@tanstack/react-router'
import {
  Autocomplete,
  AutocompleteSearchField,
  ListBox,
  ListBoxHeader,
  ListBoxItem,
  ListBoxSection,
  PopoverContent
} from '@pact-design/react'
import { RiFileTextLine, RiHashtag } from '@remixicon/react'
import {
  getSearchEntryById,
  searchDocs,
  splitHighlightSegments,
  tokenizeQuery
} from '../../utils/doc-search'

function HighlightedText({ text, tokens }: { text: string; tokens: string[] }) {
  const segments = useMemo(() => splitHighlightSegments(text, tokens), [text, tokens])

  return (
    <>
      {segments.map((segment, index) =>
        segment.match ? (
          <mark
            key={index}
            className="bg-transparent text-primary-text font-semibold"
          >
            {segment.text}
          </mark>
        ) : (
          <span key={index}>{segment.text}</span>
        )
      )}
    </>
  )
}

export function GlobalSearch() {
  const navigate = useNavigate()
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const basePath = import.meta.env.BASE_URL.replace(/\/$/, '')
  const currentRoutePath = basePath && pathname.startsWith(basePath)
    ? pathname.slice(basePath.length) || '/'
    : pathname

  const triggerRef = useRef<HTMLDivElement>(null)
  const [query, setQuery] = useState('')
  const [isOpen, setIsOpen] = useState(false)

  const trimmedQuery = query.trim()
  const tokens = useMemo(() => tokenizeQuery(query), [query])
  const groups = useMemo(() => searchDocs(query), [query])

  const shouldShowPopover = isOpen && trimmedQuery.length > 0

  // Focus search input with ⌘K / Ctrl+K or `/`
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const isCmdK = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k'
      const target = event.target as HTMLElement | null
      const isEditable = Boolean(
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      )
      const isSlash = event.key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey && !isEditable

      if (!isCmdK && !isSlash) return

      const input = triggerRef.current?.querySelector('input')
      if (!input) return

      event.preventDefault()
      input.focus()
      input.select()
      if (input.value.trim().length > 0) {
        setIsOpen(true)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const handleInputChange = useCallback((value: string) => {
    setQuery(value)
    setIsOpen(value.trim().length > 0)
  }, [])

  const handleAction = useCallback((key: string | number) => {
    const entry = getSearchEntryById(String(key))
    if (!entry) return

    setIsOpen(false)
    setQuery('')

    const input = triggerRef.current?.querySelector('input')
    input?.blur()

    const samePage = currentRoutePath === entry.route
    if (samePage) {
      if (entry.hash) {
        const el = document.getElementById(entry.hash)
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }
        window.history.replaceState(null, '', `${pathname}#${entry.hash}`)
      } else {
        document.querySelector('main')?.scrollTo({ top: 0, behavior: 'smooth' })
        window.history.replaceState(null, '', pathname)
      }
      return
    }

    void navigate({
      to: entry.route,
      hash: entry.hash
    })
  }, [currentRoutePath, navigate, pathname])

  return (
    <div ref={triggerRef} className="w-56 sm:w-64 lg:w-72 shrink-0">
      <Autocomplete
        inputValue={query}
        onInputChange={handleInputChange}
        filter={() => true}
      >
        <AutocompleteSearchField
          size="sm"
          aria-label="搜尋文件"
          placeholder="搜尋文件… (⌘K)"
          onFocus={() => {
            if (trimmedQuery.length > 0) {
              setIsOpen(true)
            }
          }}
          onClear={() => {
            setQuery('')
            setIsOpen(false)
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              setIsOpen(false)
            }
          }}
        />

        <PopoverContent
          isNonModal
          triggerRef={triggerRef}
          isOpen={shouldShowPopover}
          onOpenChange={(open) => {
            if (!open) setIsOpen(false)
          }}
          placement="bottom start"
          offset={6}
          className="w-28rem max-w-[calc(100vw-2rem)] p-0 overflow-hidden"
        >
          {groups.length > 0 ? (
            <ListBox
              aria-label="搜尋結果"
              selectionMode="none"
              onAction={handleAction}
              className="max-h-28rem p-xs gap-xs"
            >
              {groups.map((group) => (
                <ListBoxSection key={group.name} className="gap-2xs">
                  <ListBoxHeader className="px-sm py-2xs text-label-xs font-semibold text-fg-muted bg-layer-2 rounded-2xs">
                    {group.name}
                  </ListBoxHeader>

                  {group.hits.map(({ entry, snippet }) => (
                    <ListBoxItem
                      key={entry.id}
                      id={entry.id}
                      textValue={entry.title}
                      className="h-auto py-xs px-sm items-start [&_.pd-collection-item-label]:w-full [&_.pd-collection-item-label]:whitespace-normal"
                    >
                      <div className="flex items-start gap-sm w-full min-w-0">
                        <span
                          className="mt-2px inline-flex items-center justify-center w-5 h-5 rounded-2xs bg-layer-2 border border-subtle text-fg-subtle shrink-0"
                          aria-hidden="true"
                        >
                          {entry.kind === 'page' ? (
                            <RiFileTextLine className="w-3.5 h-3.5" />
                          ) : (
                            <RiHashtag className="w-3.5 h-3.5" />
                          )}
                        </span>

                        <div className="flex flex-col gap-3xs min-w-0 flex-1">
                          <div className="text-label-sm text-fg leading-snug truncate">
                            <HighlightedText text={entry.title} tokens={tokens} />
                          </div>
                          {snippet && (
                            <div className="text-caption-md text-fg-subtle leading-snug line-clamp-2">
                              <HighlightedText text={snippet} tokens={tokens} />
                            </div>
                          )}
                        </div>
                      </div>
                    </ListBoxItem>
                  ))}
                </ListBoxSection>
              ))}
            </ListBox>
          ) : (
            <div className="px-md py-lg text-center text-body-sm text-fg-subtle">
              找不到與「<strong className="text-fg font-medium">{trimmedQuery}</strong>」相符的文件
            </div>
          )}
        </PopoverContent>
      </Autocomplete>
    </div>
  )
}

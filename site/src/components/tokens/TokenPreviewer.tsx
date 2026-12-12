import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import {
  Button,
  SearchField,
  Select,
  SelectItem,
  Separator,
  Tab,
  TabList,
  Tabs,
  ToggleButton,
  ToggleButtonGroup
} from '@pact-design/react'
import {
  RiArrowLeftLine,
  RiCheckLine,
  RiFileCopyLine,
  RiMoonLine,
  RiSunLine
} from '@remixicon/react'
import { copyTokenText } from '../demos/token-showcase-shared'
import {
  buildTokenPreviewerData,
  type PreviewTier,
  type PreviewTokenGroup,
  type PreviewTokenRow
} from '../../utils/token-previewer'
import type { ThemeMode } from '../../types/tokens'
import { TokenSampleCell } from './TokenSampleCell'

const TIER_TABS: ReadonlyArray<{ id: PreviewTier; label: string }> = [
  { id: 'global', label: 'Global' },
  { id: 'system', label: 'System' },
  { id: 'component', label: 'Component' }
]

function CssVarCopyCell({ row }: { row: PreviewTokenRow }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async() => {
    await copyTokenText(row.cssVar)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1200)
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={`點擊複製 ${row.cssVar}（${row.id}）`}
      className="group inline-flex items-center gap-xs max-w-full text-left bg-transparent border-0 p-0 cursor-pointer"
    >
      <code className="px-xs py-3xs rounded-2xs bg-muted border border-subtle group-hover:border-strong text-mono-xs text-fg break-all">
        {row.cssVar}
      </code>
      <span
        className="inline-flex items-center justify-center shrink-0 text-fg-subtle group-hover:text-fg transition-colors"
        aria-hidden="true"
      >
        {copied ? (
          <RiCheckLine className="w-3.5 h-3.5 text-fg-success" />
        ) : (
          <RiFileCopyLine className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100" />
        )}
      </span>
    </button>
  )
}

function TokenGroupSection({
  group,
  theme
}: {
  group: PreviewTokenGroup
  theme: ThemeMode
}) {
  return (
    <section
      id={group.id}
      aria-labelledby={`${group.id}-heading`}
      className="flex flex-col gap-sm scroll-mt-md"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-xs">
        <div className="flex items-baseline gap-xs min-w-0">
          <h2
            id={`${group.id}-heading`}
            className="m-0 text-heading-sm font-semibold text-fg"
          >
            {group.title}
          </h2>
          <span className="text-mono-xs text-fg-subtle tabular-nums">
            {group.rows.length}
          </span>
        </div>
        {group.subtitle && (
          <span className="text-caption-md text-fg-subtle">{group.subtitle}</span>
        )}
      </div>

      <div className="max-w-full overflow-x-auto rounded-sm border border-default bg-default">
        <table className="w-full border-collapse text-left text-body-sm">
          <thead>
            <tr className="bg-muted border-b border-default">
              {group.hasSamples && (
                <th className="h-control-sm py-2xs px-xs sm:px-sm text-label-xs font-medium text-fg-muted whitespace-nowrap w-20">
                  Sample
                </th>
              )}
              <th className="h-control-sm py-2xs px-xs sm:px-sm text-label-xs font-medium text-fg-muted whitespace-nowrap">
                CSS variable
              </th>
              <th className="h-control-sm py-2xs px-xs sm:px-sm text-label-xs font-medium text-fg-muted whitespace-nowrap">
                Output value
              </th>
              <th className="h-control-sm py-2xs px-xs sm:px-sm text-label-xs font-medium text-fg-muted whitespace-nowrap">
                Source value
              </th>
            </tr>
          </thead>
          <tbody>
            {group.rows.map((row) => (
              <tr
                key={row.id}
                className="border-b border-subtle last:border-b-0 hover:bg-subtle transition-colors"
              >
                {group.hasSamples && (
                  <td className="py-xs px-xs sm:px-sm align-middle">
                    <TokenSampleCell row={row} theme={theme} />
                  </td>
                )}
                <td className="py-xs px-xs sm:px-sm align-middle">
                  <CssVarCopyCell row={row} />
                </td>
                <td className="py-xs px-xs sm:px-sm align-middle font-mono text-mono-xs text-fg tabular-nums">
                  {row.outputValue}
                </td>
                <td className="py-xs px-xs sm:px-sm align-middle font-mono text-mono-xs text-fg-subtle break-all">
                  {row.sourceValue}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export function TokenPreviewer() {
  const navigate = useNavigate()
  const scrollRef = useRef<HTMLDivElement>(null)

  // Independent theme state — scoped strictly to the preview content area
  const [previewTheme, setPreviewTheme] = useState<ThemeMode>('light')
  const [tier, setTier] = useState<PreviewTier>('system')
  const [selectedFilter, setSelectedFilter] = useState<string>('all')
  const [query, setQuery] = useState<string>('')
  const [activeGroupId, setActiveGroupId] = useState<string>('')

  useEffect(() => {
    document.title = 'Token Previewer | Pact Design'
  }, [])

  const snapshot = useMemo(
    () => buildTokenPreviewerData({ theme: previewTheme, tier, selectedFilter, query }),
    [previewTheme, tier, selectedFilter, query]
  )

  const effectiveFilter = snapshot.filterOptions.some((o) => o.id === selectedFilter)
    ? selectedFilter
    : 'all'

  // Scroll-spy for right-side ON THIS PAGE jump navigation
  useEffect(() => {
    const container = scrollRef.current
    if (!container || snapshot.groups.length === 0) return

    const handleScroll = () => {
      const containerRect = container.getBoundingClientRect()
      let current = snapshot.groups[0]?.id ?? ''

      for (const group of snapshot.groups) {
        const el = document.getElementById(group.id)
        if (!el) continue
        if (el.getBoundingClientRect().top - containerRect.top <= 96) {
          current = group.id
        } else {
          break
        }
      }

      setActiveGroupId(current)
    }

    container.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll()

    return () => container.removeEventListener('scroll', handleScroll)
  }, [snapshot.groups])

  const handleTierChange = useCallback((nextTier: PreviewTier) => {
    setTier(nextTier)
    setSelectedFilter('all')
    scrollRef.current?.scrollTo({ top: 0 })
  }, [])

  const handleFilterChange = useCallback((nextFilter: string) => {
    setSelectedFilter(nextFilter)
    scrollRef.current?.scrollTo({ top: 0 })
  }, [])

  const handleJumpToGroup = useCallback((id: string) => {
    const el = document.getElementById(id)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
      setActiveGroupId(id)
    }
  }, [])

  const resolvedActiveId = snapshot.groups.some((g) => g.id === activeGroupId)
    ? activeGroupId
    : (snapshot.groups[0]?.id ?? '')

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-hidden bg-default text-fg">
      {/* Previewer Sub-Header (inherits site theme) */}
      <div className="flex flex-wrap items-center justify-between gap-sm px-sm sm:px-md lg:px-xl py-sm bg-subtle border-b border-default shrink-0">
        <div className="flex items-center gap-xs sm:gap-sm min-w-0">
          <Button
            variant="ghost"
            color="neutral"
            size="sm"
            onClick={() => navigate({ to: '/foundations/$id', params: { id: 'design-token' } })}
            className="shrink-0"
          >
            <RiArrowLeftLine />
            <span>返回 Design Token</span>
          </Button>

          <Separator orientation="vertical" className="h-4 hidden sm:block" />

          <div className="hidden sm:flex items-baseline gap-xs min-w-0">
            <h1 className="m-0 text-label-lg font-semibold text-fg truncate">
              Token Previewer
            </h1>
            <span className="text-mono-xs ml-md text-fg-subtle tabular-nums shrink-0">
              {snapshot.filteredCount}/{snapshot.totalInTier}
            </span>
          </div>
        </div>

        {/* Independent Previewer Theme Switch */}
        <ToggleButtonGroup
          aria-label="預覽主題模式"
          selectionMode="single"
          disallowEmptySelection
          selectedKeys={new Set([previewTheme])}
          onSelectionChange={(keys) => {
            const next = [...keys][0]
            if (next === 'light' || next === 'dark') {
              setPreviewTheme(next)
            }
          }}
        >
          <ToggleButton id="light" size="sm" variant="solid" color="primary">
            <RiSunLine />
            <span className="hidden sm:inline">淺色 Light</span>
          </ToggleButton>
          <ToggleButton id="dark" size="sm" variant="solid" color="primary">
            <RiMoonLine />
            <span className="hidden sm:inline">深色 Dark</span>
          </ToggleButton>
        </ToggleButtonGroup>
      </div>

      {/* Tier Tabs, Type Select & Search Toolbar (inherits site theme) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-sm px-sm sm:px-md lg:px-xl py-sm bg-default border-b border-default shrink-0">
        <Tabs
          variant="segmented"
          size="sm"
          selectedKey={tier}
          onSelectionChange={(key) => {
            const next = String(key)
            if (next === 'global' || next === 'system' || next === 'component') {
              handleTierChange(next)
            }
          }}
          className="shrink-0"
        >
          <TabList aria-label="Token 層級" className="w-full md:w-auto">
            {TIER_TABS.map(({ id, label }) => (
              <Tab key={id} id={id} className="flex-1 md:flex-none justify-center gap-2xs">
                <span>{label}</span>
                <span className="text-mono-xs text-fg-subtle tabular-nums">
                  {snapshot.tierCounts[id]}
                </span>
              </Tab>
            ))}
          </TabList>
        </Tabs>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-xs flex-1 md:justify-end min-w-0">
          <Select
            size="sm"
            aria-label="篩選 Token 類型"
            selectedKey={effectiveFilter}
            onSelectionChange={(key) => {
              if (key !== null) handleFilterChange(String(key))
            }}
            className="w-full sm:w-56 shrink-0"
          >
            {snapshot.filterOptions.map((opt) => (
              <SelectItem
                key={opt.id}
                id={opt.id}
                textValue={`${opt.label} (${opt.count})`}
              >
                <div className="flex items-center justify-between gap-sm w-full">
                  <span className="truncate">{opt.label}</span>
                  <span className="text-mono-xs text-fg-subtle tabular-nums shrink-0">
                    {opt.count}
                  </span>
                </div>
              </SelectItem>
            ))}
          </Select>

          <SearchField
            size="sm"
            aria-label="搜尋 Token"
            placeholder="搜尋變數名稱、來源或輸出值…"
            value={query}
            onValueChange={setQuery}
            onClear={() => setQuery('')}
            className="w-full sm:w-64 lg:w-72"
          />
        </div>
      </div>

      {/* Main Scrollable Content + Right-Side Jump TOC (scoped independent theme) */}
      <div
        ref={scrollRef}
        data-theme={previewTheme}
        style={{ colorScheme: previewTheme }}
        className="flex-1 min-h-0 overflow-y-auto bg-default text-fg px-sm sm:px-md lg:px-xl py-lg"
      >
        <div className="max-w-7xl mx-auto flex gap-2xl items-start">
          <div className="flex-1 min-w-0 flex flex-col gap-2xl pb-2xl">
            <div className="flex flex-col gap-2xs">
              <div className="flex items-center gap-xs text-caption-md text-fg-subtle">
                <span className="uppercase font-medium text-fg-primary">{tier}</span>
                <span aria-hidden="true">/</span>
                <span>
                  {snapshot.filterOptions.find((o) => o.id === effectiveFilter)?.label ?? '全部類型'}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  目前預覽：<strong className="text-fg font-medium">{previewTheme === 'dark' ? '深色 Dark' : '淺色 Light'}</strong>
                </span>
              </div>
            </div>

            {snapshot.groups.length > 0 ? (
              snapshot.groups.map((group) => (
                <TokenGroupSection
                  key={group.id}
                  group={group}
                  theme={previewTheme}
                />
              ))
            ) : (
              <div className="p-2xl text-center rounded-sm border border-default bg-subtle text-body-sm text-fg-subtle">
                找不到符合「<strong className="text-fg font-medium">{query}</strong>」的 Design Token
              </div>
            )}
          </div>

          {snapshot.groups.length > 1 && (
            <aside
              aria-label="本頁目錄"
              className="hidden xl:block w-52 shrink-0 sticky top-md self-start max-h-[calc(100dvh-11rem)] overflow-y-auto"
            >
              <div className="text-label-xs font-semibold text-fg-subtle uppercase tracking-wider mb-xs pl-md">
                On this page
              </div>
              <nav className="flex flex-col border-l border-default">
                {snapshot.groups.map((group) => {
                  const isActive = resolvedActiveId === group.id
                  return (
                    <a
                      key={group.id}
                      href={`#${group.id}`}
                      onClick={(e) => {
                        e.preventDefault()
                        handleJumpToGroup(group.id)
                      }}
                      className={`py-2xs pl-md text-label-sm transition-colors block text-left -ml-1px border-l-2 cursor-pointer truncate ${
                        isActive
                          ? 'border-primary-strong text-fg font-medium'
                          : 'border-transparent text-fg-subtle hover:text-fg'
                      }`}
                    >
                      {group.title}
                    </a>
                  )
                })}
              </nav>
            </aside>
          )}
        </div>
      </div>
    </div>
  )
}

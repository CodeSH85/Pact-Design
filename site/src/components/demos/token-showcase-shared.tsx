import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import {
  calculateAPCA,
  calculateContrast,
  getApcaLevel,
  getWcagLevel
} from '@pact-design/tokens/utils/contrast.js'
import {
  dimensionToPx,
  formatTokenValue,
  getCategoryFromPath,
  toCssVarName,
  tryResolveToken
} from '@pact-design/tokens/utils/token.js'
import { toast } from '@pact-design/react'
import { RiCheckLine, RiFileCopyLine } from '@remixicon/react'
import { StatusPill, type StatusPillTone } from '../ui/StatusPill'
import { loadTokenCatalog } from '../../utils/tokens-loader'
import type { ResolvedTokenEntry, ThemeMode, Token, TokenValue } from '../../types/tokens'

export function apcaTone(css: string): StatusPillTone {
  switch (css) {
    case 'aaa':
      return 'success'
    case 'aa':
      return 'info'
    case 'large':
      return 'warning'
    default:
      return 'danger'
  }
}

export function useSiteTheme(): ThemeMode {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    if (typeof document !== 'undefined') {
      return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'
    }
    return 'light'
  })

  useEffect(() => {
    const onSiteThemeChange = (e: Event) => {
      const next = (e as CustomEvent<{ theme?: ThemeMode }>).detail?.theme
      if (next === 'light' || next === 'dark') {
        setTheme(next)
      }
    }
    window.addEventListener('pact:theme-change', onSiteThemeChange)
    return () => window.removeEventListener('pact:theme-change', onSiteThemeChange)
  }, [])

  return theme
}

const resolvedCache: Partial<Record<ThemeMode, Map<string, ResolvedTokenEntry>>> = {}

function getResolvedMap(theme: ThemeMode, tokens: Map<string, Token>): Map<string, ResolvedTokenEntry> {
  const cached = resolvedCache[theme]
  if (cached) return cached
  const map = new Map<string, ResolvedTokenEntry>(
    [...tokens.values()].map((t) => [t.id, tryResolveToken(t, tokens)])
  )
  resolvedCache[theme] = map
  return map
}

export function useTokenCatalogData() {
  const theme = useSiteTheme()

  return useMemo(() => {
    const catalog = loadTokenCatalog()
    const tokens = theme === 'dark' ? catalog.darkTokens : catalog.lightTokens
    const resolved = getResolvedMap(theme, tokens)
    const all = [...tokens.values()]

    const has = (id?: string): id is string => !!id && tokens.has(id)
    const pick = (...ids: string[]): string | undefined => ids.find(has)
    const val = (id?: string): TokenValue | undefined => (id ? resolved.get(id)?.value : undefined)
    const v = (id?: string, fallback = ''): string =>
      has(id) ? `var(${toCssVarName(id)}${fallback ? `, ${fallback}` : ''})` : fallback
    const byType = (type: string): Token[] => all.filter((t) => t.type === type)
    const inFile = (word: string): Token[] => all.filter((t) => getCategoryFromPath(t.file) === word)
    const isSystem = (t: Token): boolean => t.path[1] === 'system'
    const cleanPath = (t: Token): string[] => t.path.filter((seg) => seg !== '$root')
    const displayPath = (t: Token): string => cleanPath(t).slice(2).join('.')
    const leafName = (t: Token): string => cleanPath(t).at(-1) ?? ''

    const fontStyle = (id?: string): CSSProperties => {
      if (!has(id)) return {}
      const n = toCssVarName(id)
      return {
        font: `var(${n})`,
        letterSpacing: `var(${n}-letter-spacing)`
      }
    }

    return {
      theme,
      tokens,
      resolved,
      all,
      has,
      pick,
      val,
      v,
      byType,
      inFile,
      isSystem,
      cleanPath,
      displayPath,
      leafName,
      fontStyle
    }
  }, [theme])
}

export async function copyTokenText(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text)
  } catch {
    const el = document.createElement('textarea')
    el.value = text
    el.setAttribute('readonly', '')
    el.style.position = 'fixed'
    el.style.opacity = '0'
    document.body.appendChild(el)
    el.select()
    document.execCommand('copy')
    document.body.removeChild(el)
  }
  toast.info(`已複製 ${text}`, undefined, { timeout: 1800 })
}

export function cssVarExpr(tokenId: string): string {
  return `var(${toCssVarName(tokenId)})`
}

export function formatDimWithPx(value: TokenValue | undefined): string {
  const raw = formatTokenValue('dimension', value)
  if (!raw) return ''
  const pxNum = dimensionToPx(value)
  if (typeof pxNum === 'number' && !Number.isNaN(pxNum)) {
    const rounded = Number.isInteger(pxNum) ? `${pxNum}px` : `${Number(pxNum.toFixed(2))}px`
    if (raw === rounded) return raw
    return `${rounded} (${raw})`
  }
  return raw
}

export function formatMultiple(value: TokenValue | undefined, basePx = 8): string {
  const pxNum = dimensionToPx(value)
  if (typeof pxNum !== 'number' || Number.isNaN(pxNum) || pxNum === 0) return '—'
  const mult = pxNum / basePx
  if (mult < 0.25) return '—'
  const clean = Number.isInteger(mult) ? String(mult) : String(Number(mult.toFixed(2)))
  return `${clean}×`
}

export interface TokenCodeChipProps {
  tokenId: string
  label: string
  copyValue?: string
}

export function TokenCodeChip({ tokenId, label, copyValue }: TokenCodeChipProps) {
  const [copied, setCopied] = useState(false)
  const target = copyValue ?? cssVarExpr(tokenId)

  const handleClick = async() => {
    await copyTokenText(target)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1200)
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      title={`點擊複製 ${target}（${tokenId}）`}
      className="group inline-flex items-center gap-2xs max-w-full px-xs py-3xs rounded-2xs bg-layer-2 border border-subtle hover:border-strong hover:bg-layer-2-hover text-mono-xs text-fg cursor-pointer transition-colors"
    >
      <span className="truncate">{label}</span>
      {copied ? (
        <RiCheckLine className="w-3 h-3 shrink-0 text-success-text" aria-hidden="true" />
      ) : (
        <RiFileCopyLine className="w-3 h-3 shrink-0 text-fg-subtle opacity-60 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity" aria-hidden="true" />
      )}
    </button>
  )
}

export interface ContrastBadgeProps {
  txtVal: TokenValue | undefined
  bgVal: TokenValue | undefined
}

export function ContrastBadge({ txtVal, bgVal }: ContrastBadgeProps) {
  const lc = calculateAPCA(txtVal, bgVal)
  const apca = getApcaLevel(lc)
  const ratio = calculateContrast(txtVal, bgVal)
  const wcag = getWcagLevel(ratio)
  const sign = lc > 0 ? `+${lc.toFixed(1)}` : lc.toFixed(1)

  return (
    <StatusPill
      tone={apcaTone(apca.css)}
      size="xs"
      title={`APCA: Lc ${sign} (${apca.usage}) · WCAG 2.1: ${ratio.toFixed(2)}:1 (${wcag})`}
      className="w-fit font-mono font-medium"
    >
      <span>Lc {Math.abs(lc).toFixed(1)} · {apca.tier}</span>
      <small className="opacity-75">({ratio.toFixed(1)}:1)</small>
    </StatusPill>
  )
}

export interface TokenSpecTableColumn {
  key: string
  header: string
  className?: string
}

export interface TokenSpecTableProps {
  title?: string
  description?: string
  action?: ReactNode
  columns: ReadonlyArray<TokenSpecTableColumn>
  children: ReactNode
}

export function TokenSpecTable({
  title,
  description,
  action,
  columns,
  children
}: TokenSpecTableProps) {
  return (
    <div className="flex flex-col gap-xs my-xs">
      {(title || description || action) && (
        <div className="flex flex-wrap items-end justify-between gap-xs">
          <div className="flex flex-col gap-3xs">
            {title && <h3 className="m-0 text-label-md font-medium text-fg">{title}</h3>}
            {description && <p className="m-0 text-caption-md text-fg-subtle">{description}</p>}
          </div>
          {action}
        </div>
      )}
      <div className="max-w-full overflow-x-auto border border-default rounded-xs bg-layer-1">
        <table className="w-full border-collapse text-left text-body-sm">
          <thead>
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`h-control-sm py-2xs px-xs sm:px-sm bg-layer-2 text-fg-muted text-label-sm font-medium border-b border-default whitespace-nowrap ${col.className ?? ''}`.trim()}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>{children}</tbody>
        </table>
      </div>
    </div>
  )
}

export function TokenSpecRow({ children }: { children: ReactNode }) {
  return (
    <tr className="hover:bg-layer-1-hover last:[&_td]:border-b-0">
      {children}
    </tr>
  )
}

export function TokenSpecCell({
  children,
  className = ''
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <td className={`py-2xs px-xs sm:py-xs sm:px-sm bg-layer-1 border-b border-subtle text-fg align-middle ${className}`.trim()}>
      {children}
    </td>
  )
}

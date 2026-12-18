import {
  colorValueToCss,
  colorValueToHex,
  colorValueToOklch
} from '@pact-design/tokens/utils/color.js'
import {
  dimensionToCss,
  dimensionToPx,
  formatTokenValue,
  getCategoryFromPath,
  parseTokenRef,
  toCssVarName,
  tryResolveToken
} from '@pact-design/tokens/utils/token.js'
import { loadTokenCatalog } from './tokens-loader'
import type {
  ColorObjectValue,
  ThemeMode,
  Token,
  TokenValue
} from '../types/tokens'

export type PreviewTier = 'global' | 'system' | 'component'

export interface FilterOption {
  id: string
  label: string
  count: number
}

export type SampleKind =
  | 'color-bg'
  | 'color-fg'
  | 'color-border'
  | 'typography'
  | 'font-weight'
  | 'font-family'
  | 'radius'
  | 'border-width'
  | 'border-style'
  | 'outline-offset'
  | 'spacing'
  | 'size'
  | 'layout'
  | 'shadow'
  | 'opacity'
  | 'duration'
  | 'easing'
  | 'none'

export interface PreviewTokenRow {
  id: string
  cssVar: string
  path: string[]
  tier: PreviewTier
  category: string
  type: string
  sourceValue: string
  outputValue: string
  sampleKind: SampleKind
  resolvedValue: TokenValue | undefined
  resolvedCss: string
  resolvedHex?: string
  resolvedAlpha?: number
  resolvedPx?: number | null
}

export interface PreviewTokenGroup {
  id: string
  title: string
  subtitle?: string
  hasSamples: boolean
  rows: PreviewTokenRow[]
}

const DOMAIN_ORDER = [
  'color',
  'typography',
  'spacing',
  'sizing',
  'layout',
  'border',
  'elevation',
  'motion',
  'opacity'
] as const

const DOMAIN_LABELS: Record<string, string> = {
  color: '色彩 Color',
  typography: '字體 Typography',
  spacing: '間距 Spacing',
  sizing: '尺寸 Sizing',
  layout: '版面 Layout',
  border: '邊框與圓角 Border & Radius',
  elevation: '陰影與圖層 Elevation',
  motion: '動態 Motion',
  opacity: '透明度 Opacity'
}

const COMPONENT_DTCG_TYPE_ORDER = ['color', 'dimension', 'shadow', 'number'] as const

const COMPONENT_DTCG_TYPE_LABELS: Record<string, string> = {
  color: '色彩 Color',
  dimension: '尺寸與間距 Dimension',
  shadow: '陰影 Shadow',
  number: '層級數值 Number'
}

function titleCase(segment: string): string {
  return segment
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

function slugifyId(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function roundNum(n: number, digits = 3): string {
  return String(Number(n.toFixed(digits)))
}

function resolveColorWithAlphaExtension(
  token: Token,
  resolvedVal: TokenValue | undefined,
  tokens: Map<string, Token>
): { value: TokenValue | undefined; alphaRef: string | null; alphaNum: number } {
  const extensions = (token.node as { $extensions?: Record<string, unknown> }).$extensions
  const rawAlpha = extensions?.['org.pact.alpha']
  if (rawAlpha === undefined) {
    const existingAlpha =
      resolvedVal && typeof resolvedVal === 'object' && !Array.isArray(resolvedVal) && 'alpha' in resolvedVal
        ? Number((resolvedVal as Partial<ColorObjectValue>).alpha ?? 1)
        : 1
    return { value: resolvedVal, alphaRef: null, alphaNum: existingAlpha }
  }

  const alphaRef = parseTokenRef(rawAlpha)
  let alphaNum = typeof rawAlpha === 'number' ? rawAlpha : 1
  if (alphaRef) {
    const target = tokens.get(alphaRef)
    if (target) {
      const resolvedAlpha = tryResolveToken(target, tokens).value
      if (typeof resolvedAlpha === 'number') {
        alphaNum = resolvedAlpha
      }
    }
  }

  if (resolvedVal && typeof resolvedVal === 'object' && !Array.isArray(resolvedVal) && 'components' in resolvedVal) {
    return {
      value: { ...(resolvedVal as ColorObjectValue), alpha: alphaNum },
      alphaRef,
      alphaNum
    }
  }

  return { value: resolvedVal, alphaRef, alphaNum }
}

function formatSourcePart(raw: unknown): string {
  if (raw === undefined || raw === null) return '—'
  const ref = parseTokenRef(raw)
  if (ref) return `{${ref}}`
  if (typeof raw === 'string' || typeof raw === 'number' || typeof raw === 'boolean') {
    return String(raw)
  }
  if (Array.isArray(raw)) {
    return raw.join(', ')
  }
  if (typeof raw === 'object') {
    const obj = raw as Record<string, unknown>
    if ('colorSpace' in obj && Array.isArray(obj.components)) {
      const [L, C, H] = obj.components as number[]
      const alpha = typeof obj.alpha === 'number' && obj.alpha < 1 ? ` / ${roundNum(obj.alpha, 2)}` : ''
      return `oklch(${roundNum(L)} ${roundNum(C, 4)} ${roundNum(H, 2)}${alpha})`
    }
    if ('value' in obj && 'unit' in obj) {
      return dimensionToCss(obj)
    }
  }
  return JSON.stringify(raw)
}

function formatSourceValue(token: Token, alphaRef: string | null): string {
  const raw = token.node.$value
  const directRef = parseTokenRef(raw)
  if (directRef) {
    return alphaRef ? `{${directRef}} · α {${alphaRef}}` : `{${directRef}}`
  }

  if (token.type === 'typography' && raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const t = raw as Record<string, unknown>
    return [
      formatSourcePart(t.fontSize),
      `/ ${formatSourcePart(t.lineHeight)}`,
      `· ${formatSourcePart(t.fontWeight)}`,
      `· ls ${formatSourcePart(t.letterSpacing)}`
    ].join(' ')
  }

  if (token.type === 'shadow' && raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const s = raw as Record<string, unknown>
    return [
      formatSourcePart(s.offsetX),
      formatSourcePart(s.offsetY),
      formatSourcePart(s.blur),
      formatSourcePart(s.spread),
      `· ${formatSourcePart(s.color)}`
    ].join(' ')
  }

  if (token.type === 'cubicBezier' && Array.isArray(raw)) {
    return `cubic-bezier(${raw.join(', ')})`
  }

  return formatSourcePart(raw)
}

function formatColorOutput(value: TokenValue | undefined): {
  output: string
  css: string
  hex?: string
  alpha: number
} {
  if (typeof value === 'string') {
    if (value === 'transparent') {
      return { output: 'transparent', css: 'transparent', alpha: 0 }
    }
    const hex = colorValueToHex(value)
    return { output: hex, css: value, hex, alpha: 1 }
  }

  if (value && typeof value === 'object' && !Array.isArray(value) && 'components' in value) {
    const obj = value as ColorObjectValue
    const [L, C, H] = colorValueToOklch(obj)
    const alpha = obj.alpha !== undefined ? Number(obj.alpha) : 1
    const hex = colorValueToHex(obj)
    const alphaSuffix = alpha < 1 ? ` / ${roundNum(alpha, 2)}` : ''
    const oklchStr = `oklch(${roundNum(L)} ${roundNum(C, 4)} ${roundNum(H, 2)}${alphaSuffix})`
    const css = colorValueToCss(obj)
    return {
      output: `${hex} · ${oklchStr}`,
      css,
      hex,
      alpha
    }
  }

  const fallback = formatTokenValue('color', value)
  return { output: fallback || '—', css: fallback || 'transparent', alpha: 1 }
}

function classifySampleKind(token: Token): SampleKind {
  const clean = token.path.filter((seg) => seg !== '$root')
  const joined = clean.join('.')
  const type = token.type ?? ''

  if (type === 'color') {
    if (
      clean.includes('fg') ||
      clean.includes('text') ||
      clean.includes('icon') ||
      clean.includes('placeholder')
    ) {
      return 'color-fg'
    }
    if (clean.includes('border') && !clean.includes('halo')) {
      return 'color-border'
    }
    return 'color-bg'
  }

  if (type === 'typography') return 'typography'
  if (type === 'fontWeight') return 'font-weight'
  if (type === 'fontFamily') return 'font-family'
  if (type === 'shadow') return 'shadow'
  if (type === 'strokeStyle') return 'border-style'
  if (type === 'duration') return 'duration'
  if (type === 'cubicBezier') return 'easing'
  if (type === 'number') {
    if (clean.includes('opacity')) return 'opacity'
    return 'none'
  }

  if (type === 'dimension') {
    if (clean.includes('radius')) return 'radius'
    if (clean.includes('offset')) return 'outline-offset'
    if (clean.includes('border') && clean.includes('width')) return 'border-width'
    if (clean.includes('layout')) return 'layout'
    if (clean.includes('spacing') || joined.includes('padding') || joined.includes('gap') || joined.includes('margin')) {
      return 'spacing'
    }
    if (clean.includes('font') && (clean.includes('size') || clean.includes('letter-spacing'))) {
      return 'none'
    }
    if (clean.includes('elevation')) return 'spacing'
    return 'size'
  }

  return 'none'
}

interface GroupMeta {
  key: string
  title: string
  subtitle?: string
  order: number
}

const SYSTEM_COLOR_GROUP_ORDER: Record<string, { title: string; subtitle: string; order: number }> = {
  'bg-layering': { title: 'Background · Layering', subtitle: '工作區底層、次級容器、互動與停用背景', order: 1 },
  'bg-semantic': { title: 'Background · Semantic Roles', subtitle: '七組語意角色柔和與實心背景及互動狀態', order: 2 },
  fg: { title: 'Foreground', subtitle: '主要、次要、弱化、停用與語意前景文字色', order: 3 },
  border: { title: 'Border & Focus', subtitle: '中性邊框、語意邊框與焦點環色彩', order: 4 },
  shadow: { title: 'Shadow Colors', subtitle: '陰影色層定義', order: 5 },
  palette: { title: 'Theme Palette Aliases', subtitle: '可覆寫的七組語意角色色盤別名（Primary / Secondary / Info / Success / Warning / Danger / Neutral）', order: 6 },
  util: { title: 'Utility Colors', subtitle: '輔助基礎色', order: 7 }
}

const SYSTEM_TYPO_GROUP_ORDER: Record<string, { title: string; order: number }> = {
  family: { title: 'Font Family', order: 1 },
  weight: { title: 'Font Weight', order: 2 },
  display: { title: 'Display', order: 3 },
  heading: { title: 'Heading', order: 4 },
  body: { title: 'Body', order: 5 },
  label: { title: 'Label', order: 6 },
  caption: { title: 'Caption', order: 7 },
  mono: { title: 'Mono', order: 8 }
}

const GLOBAL_TYPO_GROUP_ORDER: Record<string, { title: string; order: number }> = {
  family: { title: 'Font Family', order: 1 },
  size: { title: 'Font Size', order: 2 },
  weight: { title: 'Font Weight', order: 3 },
  'line-height': { title: 'Line Height', order: 4 },
  'letter-spacing': { title: 'Letter Spacing', order: 5 }
}

function resolveGroupMeta(token: Token, tier: PreviewTier, category: string): GroupMeta {
  const clean = token.path.filter((seg) => seg !== '$root')
  // clean: ['pd', tier, domain, sub, ...]
  const domain = clean[2] ?? category
  const sub = clean[3] ?? ''
  const sub2 = clean[4] ?? ''

  if (tier === 'component') {
    const compName = titleCase(domain)
    return {
      key: `component-${domain}`,
      title: compName,
      subtitle: `--pd-component-${domain}-*`,
      order: 0
    }
  }

  if (category === 'color') {
    if (tier === 'global') {
      if (clean.length <= 4) {
        return { key: 'global-color-base', title: 'Base Colors', order: 0 }
      }
      if (sub === 'scrim') return { key: 'global-color-scrim', title: 'Scrim', order: 20 }
      if (sub === 'shadow') return { key: 'global-color-shadow', title: 'Shadow', order: 21 }
      return { key: `global-color-${sub}`, title: titleCase(sub), order: 10 }
    }

    // System color
    if (sub === 'bg') {
      const isLayering =
        clean.length === 4 ||
        ['base', 'layer-1', 'layer-2', 'floating', 'field', 'track', 'overlay'].includes(sub2)
      const meta = isLayering ? SYSTEM_COLOR_GROUP_ORDER['bg-layering'] : SYSTEM_COLOR_GROUP_ORDER['bg-semantic']
      return {
        key: isLayering ? 'system-color-bg-layering' : 'system-color-bg-semantic',
        title: meta.title,
        subtitle: meta.subtitle,
        order: meta.order
      }
    }
    const meta = SYSTEM_COLOR_GROUP_ORDER[sub]
    if (meta) {
      return {
        key: `system-color-${sub}`,
        title: meta.title,
        subtitle: meta.subtitle,
        order: meta.order
      }
    }
    return { key: `system-color-${sub}`, title: titleCase(sub || 'Color'), order: 99 }
  }

  if (category === 'typography') {
    const table = tier === 'global' ? GLOBAL_TYPO_GROUP_ORDER : SYSTEM_TYPO_GROUP_ORDER
    const meta = table[sub]
    return {
      key: `${tier}-font-${sub}`,
      title: meta?.title ?? titleCase(sub || 'Typography'),
      order: meta?.order ?? 99
    }
  }

  if (category === 'border') {
    if (domain === 'radius') {
      return { key: `${tier}-radius`, title: 'Border Radius', order: 1 }
    }
    if (sub === 'width') return { key: `${tier}-border-width`, title: 'Border Width', order: 2 }
    if (sub === 'style') return { key: `${tier}-border-style`, title: 'Border Style', order: 3 }
    if (sub === 'offset') return { key: `${tier}-border-offset`, title: 'Outline Offset', order: 4 }
    if (sub === 'focus') return { key: `${tier}-border-focus`, title: 'Focus Ring', order: 5 }
    return { key: `${tier}-border-${sub}`, title: titleCase(sub || 'Border'), order: 10 }
  }

  if (category === 'sizing') {
    if (tier === 'system') {
      if (sub === 'control') return { key: 'system-size-control', title: 'Control Heights', order: 1 }
      if (sub === 'icon') return { key: 'system-size-icon', title: 'Icon Sizes', order: 2 }
      return { key: 'system-size-base', title: 'Base Sizes', order: 3 }
    }
    return { key: 'global-size', title: 'Size Scale', order: 1 }
  }

  if (category === 'layout') {
    if (sub === 'breakpoint') return { key: `${tier}-layout-breakpoint`, title: 'Breakpoints', order: 1 }
    if (sub === 'container') return { key: `${tier}-layout-container`, title: 'Containers', order: 2 }
    return { key: `${tier}-layout-${sub}`, title: titleCase(sub || 'Layout'), order: 10 }
  }

  if (category === 'elevation') {
    if (tier === 'system') {
      if (sub === 'z') return { key: 'system-elevation-z', title: 'Z-Index', order: 3 }
      if (sub === 'focus') return { key: 'system-elevation-focus', title: 'Focus Elevation', order: 2 }
      return { key: 'system-elevation-shadow', title: 'Shadows', order: 1 }
    }
    if (sub === 'z-index') return { key: 'global-elevation-z', title: 'Z-Index Scale', order: 4 }
    return {
      key: `global-elevation-${sub}`,
      title: `Shadow ${titleCase(sub)}`,
      order: sub === 'offset' ? 1 : sub === 'blur' ? 2 : 3
    }
  }

  if (category === 'motion') {
    return {
      key: `${tier}-motion-${sub}`,
      title: titleCase(sub || 'Motion'),
      order: sub === 'duration' ? 1 : 2
    }
  }

  if (category === 'spacing') {
    return { key: `${tier}-spacing`, title: tier === 'global' ? 'Spacing Scale' : 'Spacing', order: 1 }
  }

  if (category === 'opacity') {
    return { key: `${tier}-opacity`, title: tier === 'global' ? 'Opacity Scale' : 'Opacity', order: 1 }
  }

  return { key: `${tier}-${category}`, title: titleCase(category), order: 50 }
}

function buildRow(token: Token, tier: PreviewTier, allTokens: Map<string, Token>): PreviewTokenRow {
  const category = tier === 'component' ? (token.type ?? 'other') : getCategoryFromPath(token.file)
  const resolved = tryResolveToken(token, allTokens)
  const type = token.type ?? 'unknown'
  const sampleKind = classifySampleKind(token)

  if (type === 'color') {
    const { value: effectiveVal, alphaRef, alphaNum } = resolveColorWithAlphaExtension(
      token,
      resolved.value,
      allTokens
    )
    const formatted = formatColorOutput(effectiveVal)
    return {
      id: token.id,
      cssVar: toCssVarName(token.path),
      path: token.path,
      tier,
      category,
      type,
      sourceValue: formatSourceValue(token, alphaRef),
      outputValue: formatted.output,
      sampleKind,
      resolvedValue: effectiveVal,
      resolvedCss: formatted.css,
      resolvedHex: formatted.hex,
      resolvedAlpha: alphaNum
    }
  }

  let resolvedCss = ''
  let outputValue = formatTokenValue(type, resolved.value, token.web)
  let resolvedPx: number | null | undefined

  if (type === 'dimension') {
    resolvedCss = dimensionToCss(resolved.value)
    resolvedPx = dimensionToPx(resolved.value)
  } else if (type === 'duration') {
    resolvedCss = dimensionToCss(resolved.value)
  } else if (type === 'cubicBezier' && Array.isArray(resolved.value)) {
    resolvedCss = `cubic-bezier(${resolved.value.join(', ')})`
  } else if (type === 'fontFamily') {
    resolvedCss = outputValue
  } else if (type === 'shadow' && resolved.value && typeof resolved.value === 'object' && !Array.isArray(resolved.value)) {
    const s = resolved.value as Record<string, TokenValue>
    const colorCss = colorValueToCss(s.color)
    resolvedCss = `${dimensionToCss(s.offsetX)} ${dimensionToCss(s.offsetY)} ${dimensionToCss(s.blur)} ${dimensionToCss(s.spread)} ${colorCss}`
  } else if (type === 'number' && typeof resolved.value === 'number') {
    resolvedCss = String(resolved.value)
    if (sampleKind === 'opacity') {
      outputValue = `${resolved.value} (${Math.round(resolved.value * 100)}%)`
    }
  } else if (resolved.value !== undefined) {
    resolvedCss = String(resolved.value)
  }

  return {
    id: token.id,
    cssVar: toCssVarName(token.path),
    path: token.path,
    tier,
    category,
    type,
    sourceValue: formatSourceValue(token, null),
    outputValue: outputValue || '—',
    sampleKind,
    resolvedValue: resolved.value,
    resolvedCss,
    resolvedPx
  }
}

export interface TierCatalogSnapshot {
  tierCounts: Record<PreviewTier, number>
  filterOptions: FilterOption[]
  groups: PreviewTokenGroup[]
  totalInTier: number
  filteredCount: number
}

export function buildTokenPreviewerData({
  theme,
  density = 'comfortable',
  tier,
  selectedFilter,
  query
}: {
  theme: ThemeMode
  density?: 'comfortable' | 'compact'
  tier: PreviewTier
  selectedFilter: string
  query: string
}): TierCatalogSnapshot {
  const catalog = loadTokenCatalog()
  const tokensMap = theme === 'dark'
    ? (density === 'compact' ? catalog.darkCompactTokens : catalog.darkTokens)
    : (density === 'compact' ? catalog.lightCompactTokens : catalog.lightTokens)

  const tierCounts: Record<PreviewTier, number> = {
    global: 0,
    system: 0,
    component: 0
  }

  const tierTokens: Token[] = []
  for (const token of tokensMap.values()) {
    const tokenTier = token.path[1] as PreviewTier | undefined
    if (tokenTier === 'global' || tokenTier === 'system' || tokenTier === 'component') {
      tierCounts[tokenTier] += 1
      if (tokenTier === tier) {
        tierTokens.push(token)
      }
    }
  }

  // Build available type/category filter options for the active tier
  const filterCounts = new Map<string, number>()
  for (const token of tierTokens) {
    const key = tier === 'component' ? (token.type ?? 'other') : getCategoryFromPath(token.file)
    filterCounts.set(key, (filterCounts.get(key) ?? 0) + 1)
  }

  const orderList: readonly string[] = tier === 'component' ? COMPONENT_DTCG_TYPE_ORDER : DOMAIN_ORDER
  const labelMap = tier === 'component' ? COMPONENT_DTCG_TYPE_LABELS : DOMAIN_LABELS

  const sortedFilterKeys = [...filterCounts.keys()].sort((a, b) => {
    const ia = orderList.indexOf(a)
    const ib = orderList.indexOf(b)
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.localeCompare(b)
  })

  const filterOptions: FilterOption[] = [
    { id: 'all', label: '全部類型 All', count: tierTokens.length },
    ...sortedFilterKeys.map((key) => ({
      id: key,
      label: labelMap[key] ?? titleCase(key),
      count: filterCounts.get(key) ?? 0
    }))
  ]

  const effectiveFilter =
    selectedFilter === 'all' || filterCounts.has(selectedFilter) ? selectedFilter : 'all'

  const q = query.trim().toLowerCase()
  const groupBuckets = new Map<string, { meta: GroupMeta; domainOrder: number; rows: PreviewTokenRow[] }>()

  for (const token of tierTokens) {
    const filterKey = tier === 'component' ? (token.type ?? 'other') : getCategoryFromPath(token.file)
    if (effectiveFilter !== 'all' && filterKey !== effectiveFilter) continue

    const row = buildRow(token, tier, tokensMap)
    const meta = resolveGroupMeta(token, tier, filterKey)

    if (q) {
      const hay = `${row.cssVar} ${row.id} ${meta.title} ${row.sourceValue} ${row.outputValue}`.toLowerCase()
      if (!hay.includes(q)) continue
    }

    const domainIdx = tier === 'component'
      ? 0
      : Math.max(0, DOMAIN_ORDER.indexOf(filterKey as (typeof DOMAIN_ORDER)[number]))

    let bucket = groupBuckets.get(meta.key)
    if (!bucket) {
      bucket = { meta, domainOrder: domainIdx, rows: [] }
      groupBuckets.set(meta.key, bucket)
    }
    bucket.rows.push(row)
  }

  const groups: PreviewTokenGroup[] = [...groupBuckets.values()]
    .sort((a, b) => {
      if (a.domainOrder !== b.domainOrder) return a.domainOrder - b.domainOrder
      if (a.meta.order !== b.meta.order) return a.meta.order - b.meta.order
      return a.meta.title.localeCompare(b.meta.title)
    })
    .map(({ meta, rows }) => ({
      id: slugifyId(meta.key),
      title: meta.title,
      subtitle: meta.subtitle,
      hasSamples: rows.some((r) => r.sampleKind !== 'none'),
      rows
    }))

  const filteredCount = groups.reduce((acc, g) => acc + g.rows.length, 0)

  return {
    tierCounts,
    filterOptions,
    groups,
    totalInTier: tierTokens.length,
    filteredCount
  }
}

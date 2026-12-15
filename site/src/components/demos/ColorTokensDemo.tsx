import { useState } from 'react'
import { colorValueToHex, colorValueToOklch } from '@pact-design/tokens/utils/color.js'
import { calculateAPCA, calculateContrast, pickReadableTextColor } from '@pact-design/tokens/utils/contrast.js'
import { formatTokenValue, parseTokenRef } from '@pact-design/tokens/utils/token.js'
import { ToggleButton, ToggleButtonGroup } from '@pact-design/react'
import type { ContrastMode, Token } from '../../types/tokens'
import {
  ContrastBadge,
  TokenCodeChip,
  TokenSpecCell,
  TokenSpecRow,
  TokenSpecTable,
  copyTokenText,
  cssVarExpr,
  useTokenCatalogData
} from './token-showcase-shared'

interface SemanticColorPair {
  role: string
  bg: Token
  on: Token
  hover?: Token
  active?: Token
  subtle?: Token
  onSubtle?: Token
  text?: Token
  border?: Token
  borderStrong?: Token
}

const CONTRAST_MODES: ReadonlyArray<readonly [ContrastMode, string]> = [
  ['lc-white', 'APCA vs #fff'],
  ['lc-black', 'APCA vs #000'],
  ['wcag-white', 'WCAG vs #fff'],
  ['none', '隱藏對比值']
]

const OPACITY_ROLE_LABELS: Record<string, string> = {
  disabled: '停用元件整體透明度',
  muted: '次要控制項與關閉按鈕透明度',
  subtle: '輔助內文與次要說明透明度',
  halo: '焦點光暈透明度（依主題自適應）'
}

/** Short reference label: `{pd.system.color.palette.neutral.1200}` → `palette.neutral.1200`. */
function refLabel(value: unknown): string | undefined {
  return parseTokenRef(value)?.replace(/^pd\.(system|global)\.color\./, '')
}

const NEUTRAL_BG_GROUPS = new Set(['base', 'layer-1', 'layer-2', 'floating', 'field', 'track'])

type ColorPreviewKind = 'fill' | 'text' | 'border'

function ColorPreview({ kind, color }: { kind: ColorPreviewKind; color: string }) {
  const base = 'inline-flex items-center justify-center h-6 w-10 rounded-2xs'
  if (kind === 'text') {
    return (
      <span style={{ color }} className={`${base} bg-layer-2 border-sm border-subtle text-label-sm font-medium`}>
        Aa
      </span>
    )
  }
  if (kind === 'border') {
    return <span style={{ border: `2px solid ${color}` }} className={`${base} bg-layer-2`} />
  }
  return <span style={{ background: color }} className={`${base} border-sm border-default`} />
}

interface ColorTokenTableProps {
  title: string
  description?: string
  tokens: ReadonlyArray<Token>
  preview?: ColorPreviewKind
  /** Token id of the background to measure each token's contrast against; omit to hide the column. */
  contrastOn?: string
}

function ColorTokenTable({ title, description, tokens, preview = 'fill', contrastOn }: ColorTokenTableProps) {
  const { displayPath, val, v } = useTokenCatalogData()
  return (
    <TokenSpecTable
      title={title}
      description={description}
      columns={[
        { key: 'preview', header: '預覽', className: 'w-16' },
        { key: 'token', header: 'Token' },
        { key: 'value', header: '數值', className: 'w-24' },
        { key: 'ref', header: '參照' },
        ...(contrastOn ? [{ key: 'contrast', header: '對比', className: 'w-32' }] : [])
      ]}
    >
      {tokens.map((t) => (
        <TokenSpecRow key={t.id}>
          <TokenSpecCell>
            <ColorPreview kind={preview} color={v(t.id)} />
          </TokenSpecCell>
          <TokenSpecCell>
            <TokenCodeChip tokenId={t.id} label={displayPath(t)} />
          </TokenSpecCell>
          <TokenSpecCell className="text-mono-xs tabular-nums text-fg-muted whitespace-nowrap">
            {formatTokenValue('color', val(t.id))}
          </TokenSpecCell>
          <TokenSpecCell className="text-mono-xs text-fg-subtle whitespace-nowrap">
            {refLabel(t.node.$value) ?? '—'}
          </TokenSpecCell>
          {contrastOn && (
            <TokenSpecCell>
              <ContrastBadge txtVal={val(t.id)} bgVal={val(contrastOn)} />
            </TokenSpecCell>
          )}
        </TokenSpecRow>
      ))}
    </TokenSpecTable>
  )
}

function useSemanticColorPairs() {
  const data = useTokenCatalogData()
  const { byType, tokens } = data
  const onSolid = tokens.get('pd.system.color.fg.on-solid')

  const pairs: SemanticColorPair[] = byType('color')
    .filter(
      (t) =>
        t.path[1] === 'system' &&
        t.path[2] === 'color' &&
        t.path[3] === 'bg' &&
        t.path.length === 7 &&
        t.path[5] === 'solid' &&
        t.path[6] === '$root'
    )
    .map((t): SemanticColorPair | null => {
      const role = t.path[4]
      const on = role ? tokens.get(`pd.system.color.fg.${role}.on-solid`) ?? onSolid : undefined
      if (!role || !on) return null
      return {
        role,
        bg: t,
        on,
        hover: tokens.get(`pd.system.color.bg.${role}.solid.hover`),
        active: tokens.get(`pd.system.color.bg.${role}.solid.active`),
        subtle: tokens.get(`pd.system.color.bg.${role}.subtle.$root`),
        onSubtle: tokens.get(`pd.system.color.fg.${role}.strong`),
        text: tokens.get(`pd.system.color.fg.${role}.$root`),
        border: tokens.get(`pd.system.color.border.${role}.subtle`),
        borderStrong: tokens.get(`pd.system.color.border.${role}.strong`)
      }
    })
    .filter((p): p is SemanticColorPair => p !== null)

  const pairFor = (name: string): SemanticColorPair | undefined =>
    pairs.find((p) => p.role === name)

  return { ...data, pairs, pairFor }
}

export function ColorSurfaceDemo() {
  const { byType, cleanPath, pick, val, v, pairs, pairFor } = useSemanticColorPairs()

  const bgBaseId = pick('pd.system.color.bg.base.$root')
  const bgL1Id = pick('pd.system.color.bg.layer-1.$root')
  const bgL1SelectedId = pick('pd.system.color.bg.layer-1.selected', 'pd.system.color.bg.layer-2.$root')
  const bgL2Id = pick('pd.system.color.bg.layer-2.$root')
  const bgFloatingId = pick('pd.system.color.bg.floating.$root')
  const bgHoverId = pick('pd.system.color.bg.base.hover')
  const bgSelectedId = pick('pd.system.color.bg.base.selected')

  const bgTokens = byType('color').filter(
    (t) =>
      t.path[1] === 'system' &&
      t.path[2] === 'color' &&
      t.path[3] === 'bg' &&
      NEUTRAL_BG_GROUPS.has(t.path[4])
  )
  const isInteractiveBg = (t: Token): boolean => {
    const tail = cleanPath(t).slice(4)
    return tail.some(
      (seg) =>
        seg === 'hover' ||
        seg === 'active' ||
        seg === 'selected' ||
        seg === 'selected-hover' ||
        seg === 'disabled'
    )
  }
  const bgLayerTokens = bgTokens.filter((t) => !isInteractiveBg(t))
  const bgInteractiveTokens = bgTokens.filter((t) => isInteractiveBg(t))

  const copyId = (id?: string) => {
    if (id) void copyTokenText(cssVarExpr(id))
  }

  const renderBadge = (p: SemanticColorPair | undefined) => {
    if (!p) return null
    const name = p.role
    const bgCss = p.subtle ? v(p.subtle.id) : v(p.bg.id)
    const fgCss = p.onSubtle ? v(p.onSubtle.id) : v(p.on.id)
    const borderCss = p.border ? v(p.border.id) : 'transparent'
    return (
      <span
        style={{ background: bgCss, color: fgCss, borderColor: borderCss }}
        className="inline-flex items-center px-2xs py-3xs rounded-2xs border-sm text-label-xs"
      >
        {name}
      </span>
    )
  }

  if (bgTokens.length === 0) return null

  return (
    <div className="flex flex-col gap-md my-xs">
      <div className="flex flex-col gap-xs">
        <div className="flex flex-wrap items-center justify-between gap-xs sm:gap-sm">
          <h3 className="text-label-md font-medium text-fg m-0">
            多欄工作區表面階層預覽
          </h3>
          <span className="text-caption-md text-fg-subtle">點擊任意區塊可複製對應 CSS 變數</span>
        </div>

        <div className="rounded-sm border-sm border-default shadow-elevation-xs overflow-hidden flex flex-col">
          {/* TopNav */}
          <header
            onClick={() => copyId(bgL2Id)}
            title={bgL2Id ? `點擊複製 ${cssVarExpr(bgL2Id)}` : undefined}
            className="flex flex-wrap items-center justify-between gap-xs sm:gap-sm px-sm py-xs bg-layer-2 border-b border-default cursor-pointer"
          >
            <div className="flex items-center gap-xs">
              <span className="inline-flex items-center justify-center w-5 h-5 rounded-2xs bg-primary-solid text-fg-primary-on-solid text-label-xs font-bold shrink-0">
                P
              </span>
              <strong className="text-label-sm text-fg">TopNav</strong>
              <nav className="hidden sm:flex items-center gap-sm text-body-sm text-fg-subtle">
                <span>檔案 File</span>
                <span>編輯 Edit</span>
                <span>檢視 View</span>
                <span>視窗 Window</span>
              </nav>
            </div>
            <code className="text-mono-xs px-2xs py-3xs rounded-2xs bg-layer-1 text-fg-subtle border-sm border-subtle truncate max-w-full">
              bg.layer-2 ({formatTokenValue('color', val(bgL2Id))})
            </code>
          </header>

          <div className="flex min-h-56">
            {/* Left Side-Nav */}
            <aside
              onClick={() => copyId(bgL1Id)}
              title={bgL1Id ? `點擊複製 ${cssVarExpr(bgL1Id)}` : undefined}
              className="w-40 shrink-0 bg-layer-1 p-xs border-r border-default hidden sm:flex flex-col gap-2xs cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="text-label-xs text-fg-subtle">Side-Nav</span>
                <code className="text-mono-xs text-fg-subtle">bg.layer-1</code>
              </div>
              <div className="flex flex-col gap-3xs mt-3xs">
                {['總覽 Overview', '資料表 Records', '儲存體 Storage', '系統設定 Settings'].map((tool, i) => (
                  <div
                    key={tool}
                    style={
                      i === 0
                        ? { background: v(bgL1SelectedId), color: v('pd.system.color.fg.$root') }
                        : undefined
                    }
                    className={`px-xs py-3xs rounded-2xs text-body-sm ${i === 0 ? 'font-medium' : 'text-fg-subtle'}`}
                  >
                    {tool}
                  </div>
                ))}
              </div>
            </aside>

            {/* Base Canvas */}
            <div
              onClick={() => copyId(bgBaseId)}
              title={bgBaseId ? `點擊複製 ${cssVarExpr(bgBaseId)}` : undefined}
              className="flex-1 min-w-0 bg-base p-sm sm:p-md flex flex-col gap-sm cursor-pointer"
            >
              <div className="flex flex-wrap items-center justify-between gap-xs">
                <strong className="text-label-xs text-fg-subtle">
                  底層畫布 Workspace Base
                </strong>
                <code className="text-mono-xs px-2xs py-3xs rounded-2xs bg-layer-1 text-fg-subtle border-sm border-subtle truncate max-w-full">
                  bg.base ({formatTokenValue('color', val(bgBaseId))})
                </code>
              </div>

              {/* Layer-1 Content Panel */}
              <div
                onClick={(e) => {
                  e.stopPropagation()
                  copyId(bgL1Id)
                }}
                title={bgL1Id ? `點擊複製 ${cssVarExpr(bgL1Id)}` : undefined}
                className="bg-layer-1 rounded-xs border-sm border-default p-sm sm:p-md flex flex-col gap-sm cursor-pointer"
              >
                <div className="flex flex-wrap items-center justify-between gap-xs pb-2xs border-b border-default">
                  <div>
                    <strong className="text-label-sm text-fg">
                      主要內容面板 Primary Content Panel
                    </strong>
                    <div className="text-caption-md text-fg-subtle">
                      放置於 bg.base 之上，採用清晰的 bg.layer-1 承載密集資訊。
                    </div>
                  </div>
                  <code className="text-mono-xs px-2xs py-3xs rounded-2xs bg-layer-2 text-fg-subtle border-sm border-subtle">
                    bg.layer-1 ({formatTokenValue('color', val(bgL1Id))})
                  </code>
                </div>

                {/* Floating Popover */}
                <div
                  onClick={(e) => {
                    e.stopPropagation()
                    copyId(bgFloatingId)
                  }}
                  title={bgFloatingId ? `點擊複製 ${cssVarExpr(bgFloatingId)}` : undefined}
                  className="bg-floating shadow-elevation-md border-sm border-default rounded-xs p-sm flex flex-col gap-2xs cursor-pointer"
                >
                  <div className="flex flex-wrap items-center justify-between gap-xs">
                    <strong className="text-label-sm text-fg">
                      浮動操作面板 Contextual Popover
                    </strong>
                    <code className="text-mono-xs px-2xs py-3xs rounded-2xs bg-layer-1 text-fg-subtle border-sm border-subtle">
                      bg.floating + elevation.md
                    </code>
                  </div>
                  <div className="text-caption-md text-fg-subtle">
                    表面亮度為 {formatTokenValue('color', val(bgFloatingId))}，透過陰影與邊框拉開空間層次。
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <ColorTokenTable title="背景層級" description="點擊 Token 可複製 CSS 變數。" tokens={bgLayerTokens} />

      {bgInteractiveTokens.length > 0 && (
        <div className="flex flex-col gap-xs">
          <ColorTokenTable title="互動表面狀態" tokens={bgInteractiveTokens} />

          {pairs.length > 0 && (
            <div className="rounded-xs border-sm border-default bg-base overflow-x-auto">
              <div className="min-w-36rem">
                <div className="grid grid-cols-[8rem_1fr_7rem_6rem_8rem] items-center gap-sm px-sm py-2xs bg-layer-1 border-b border-default text-label-xs text-fg-subtle">
                  <span>識別碼</span>
                  <span>項目名稱（Hover / 點按檢視表面狀態）</span>
                  <span className="text-right">延遲數值</span>
                  <span>狀態</span>
                  <span>表面 Token</span>
                </div>
                <div
                  onClick={() => copyId(bgHoverId)}
                  className="grid grid-cols-[8rem_1fr_7rem_6rem_8rem] items-center gap-sm px-sm py-2xs border-b border-subtle bg-base hover:bg-base-hover active:bg-base-active text-body-sm text-fg cursor-pointer"
                >
                  <span className="text-mono-xs">ID-8042-A</span>
                  <span>Core API Gateway</span>
                  <span className="tabular-nums text-right">12.05 ms</span>
                  <span>{renderBadge(pairFor('success'))}</span>
                  <code className="text-mono-xs text-fg-subtle">base → hover</code>
                </div>
                <div
                  onClick={() => copyId(bgSelectedId)}
                  className="grid grid-cols-[8rem_1fr_7rem_6rem_8rem] items-center gap-sm px-sm py-2xs border-b border-subtle bg-base-selected hover:bg-base-selected-hover text-body-sm text-fg cursor-pointer"
                >
                  <span className="text-mono-xs">ID-8049-B</span>
                  <strong>已選取項目：Auth Token Service</strong>
                  <span className="tabular-nums text-right">108.40 ms</span>
                  <span>{renderBadge(pairFor('primary'))}</span>
                  <code className="text-mono-xs text-fg-subtle">selected → hover</code>
                </div>
                <div
                  onClick={() => copyId(bgHoverId)}
                  className="grid grid-cols-[8rem_1fr_7rem_6rem_8rem] items-center gap-sm px-sm py-2xs bg-base hover:bg-base-hover active:bg-base-active text-body-sm text-fg cursor-pointer"
                >
                  <span className="text-mono-xs">ID-8053-C</span>
                  <span>Batch Sync Worker</span>
                  <span className="tabular-nums text-right">9.10 ms</span>
                  <span>{renderBadge(pairFor('warning'))}</span>
                  <code className="text-mono-xs text-fg-subtle">base → hover</code>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export function ColorTextBorderDemo() {
  const { byType, pick } = useTokenCatalogData()
  const bgL2Id = pick('pd.system.color.bg.layer-2.$root')
  const textTokens = byType('color').filter(
    (t) => t.path[1] === 'system' && t.path[2] === 'color' && t.path[3] === 'fg' && t.path.length === 5 && t.path[4] !== 'on-solid'
  )
  const borderColorTokens = byType('color').filter(
    (t) =>
      t.path[1] === 'system' &&
      t.path[2] === 'color' &&
      t.path[3] === 'border' &&
      (t.path.length === 5 || t.path[4] === 'focus')
  )

  if (textTokens.length === 0 && borderColorTokens.length === 0) return null

  return (
    <div className="flex flex-col gap-md my-xs">
      {textTokens.length > 0 && (
        <ColorTokenTable
          title="文字色"
          description="對比值以 bg.layer-2 為背景計算。點擊 Token 可複製 CSS 變數。"
          tokens={textTokens}
          preview="text"
          contrastOn={bgL2Id}
        />
      )}
      {borderColorTokens.length > 0 && (
        <ColorTokenTable title="邊框色" tokens={borderColorTokens} preview="border" />
      )}
    </div>
  )
}

/** Semantic reference label: `{pd.system.color.palette.primary.600}` → `primary.600`. */
function roleRefLabel(token: Token): string {
  return refLabel(token.node.$value)?.replace(/^palette\./, '') ?? '自訂值'
}

function RoleRefCell({ token }: { token?: Token }) {
  return (
    <TokenSpecCell className="whitespace-nowrap">
      {token ? <TokenCodeChip tokenId={token.id} label={roleRefLabel(token)} /> : <span className="text-fg-subtle">—</span>}
    </TokenSpecCell>
  )
}

export function ColorSemanticDemo() {
  const { pick, val, v, pairs } = useSemanticColorPairs()
  const bgL1Id = pick('pd.system.color.bg.layer-1.$root')

  if (pairs.length === 0) return null

  const subtlePairs = pairs.filter((p): p is SemanticColorPair & { subtle: Token; onSubtle: Token } =>
    Boolean(p.subtle && p.onSubtle)
  )
  const textPairs = pairs.filter((p): p is SemanticColorPair & { text: Token } => Boolean(p.text))
  const roleCell = (role: string) => (
    <TokenSpecCell className="text-label-sm font-medium whitespace-nowrap">{role}</TokenSpecCell>
  )

  return (
    <div className="flex flex-col gap-md my-xs">
      <TokenSpecTable
        title="實心底色與互動狀態"
        description="預覽依序為預設、懸停與按下狀態。對比值為 on-solid 文字色對預設底色。"
        columns={[
          { key: 'role', header: '角色', className: 'w-24' },
          { key: 'preview', header: '預覽', className: 'w-36' },
          { key: 'bg', header: '底色' },
          { key: 'hover', header: '懸停' },
          { key: 'active', header: '按下' },
          { key: 'on', header: '文字色' },
          { key: 'contrast', header: '對比', className: 'w-32' }
        ]}
      >
        {pairs.map(({ role, bg, on, hover, active }) => (
          <TokenSpecRow key={bg.id}>
            {roleCell(role)}
            <TokenSpecCell>
              <div className="flex gap-3xs">
                {[bg, hover, active].map((state, i) =>
                  state ? (
                    <span
                      key={state.id}
                      title={['預設', '懸停', '按下'][i]}
                      style={{ background: v(state.id), color: v(on.id) }}
                      className="inline-flex items-center justify-center h-6 w-10 rounded-2xs text-label-xs font-medium"
                    >
                      Aa
                    </span>
                  ) : null
                )}
              </div>
            </TokenSpecCell>
            <RoleRefCell token={bg} />
            <RoleRefCell token={hover} />
            <RoleRefCell token={active} />
            <RoleRefCell token={on} />
            <TokenSpecCell>
              <ContrastBadge txtVal={val(on.id)} bgVal={val(bg.id)} />
            </TokenSpecCell>
          </TokenSpecRow>
        ))}
      </TokenSpecTable>

      {subtlePairs.length > 0 && (
        <TokenSpecTable
          title="柔和狀態容器"
          description="bg.<role>.subtle 搭配 fg.<role>.strong 與 border.<role>.subtle。對比值為文字對底色。"
          columns={[
            { key: 'role', header: '角色', className: 'w-24' },
            { key: 'preview', header: '預覽', className: 'w-36' },
            { key: 'bg', header: '底色' },
            { key: 'fg', header: '文字色' },
            { key: 'border', header: '邊框' },
            { key: 'contrast', header: '對比', className: 'w-32' }
          ]}
        >
          {subtlePairs.map(({ role, subtle, onSubtle, border }) => (
            <TokenSpecRow key={subtle.id}>
              {roleCell(role)}
              <TokenSpecCell>
                <span
                  style={{
                    background: v(subtle.id),
                    color: v(onSubtle.id),
                    border: `1px solid ${border ? v(border.id) : 'transparent'}`
                  }}
                  className="inline-flex items-center h-6 px-xs rounded-2xs text-label-xs font-medium"
                >
                  {role}
                </span>
              </TokenSpecCell>
              <RoleRefCell token={subtle} />
              <RoleRefCell token={onSubtle} />
              <RoleRefCell token={border} />
              <TokenSpecCell>
                <ContrastBadge txtVal={val(onSubtle.id)} bgVal={val(subtle.id)} />
              </TokenSpecCell>
            </TokenSpecRow>
          ))}
        </TokenSpecTable>
      )}

      {textPairs.length > 0 && (
        <TokenSpecTable
          title="語意文字與強調邊框"
          description="fg.<role> 用於連結與圖示，border.<role>.strong 用於強調外框。對比值以 bg.layer-1 為背景計算。"
          columns={[
            { key: 'role', header: '角色', className: 'w-24' },
            { key: 'preview', header: '預覽', className: 'w-36' },
            { key: 'fg', header: '文字色' },
            { key: 'border', header: '強調邊框' },
            { key: 'contrast', header: '對比', className: 'w-32' }
          ]}
        >
          {textPairs.map(({ role, text, borderStrong }) => (
            <TokenSpecRow key={text.id}>
              {roleCell(role)}
              <TokenSpecCell>
                <span
                  style={{
                    color: v(text.id),
                    border: `2px solid ${borderStrong ? v(borderStrong.id) : 'transparent'}`
                  }}
                  className="inline-flex items-center h-6 px-xs rounded-2xs bg-layer-1 text-label-xs font-medium"
                >
                  Link
                </span>
              </TokenSpecCell>
              <RoleRefCell token={text} />
              <RoleRefCell token={borderStrong} />
              <TokenSpecCell>
                {bgL1Id ? <ContrastBadge txtVal={val(text.id)} bgVal={val(bgL1Id)} /> : '—'}
              </TokenSpecCell>
            </TokenSpecRow>
          ))}
        </TokenSpecTable>
      )}
    </div>
  )
}

export function ColorGlobalPaletteDemo() {
  const { cleanPath, displayPath, inFile, val, v } = useTokenCatalogData()
  const [contrastMode, setContrastMode] = useState<ContrastMode>('lc-white')

  const rawColors = inFile('color').filter((t) => t.type === 'color' && !parseTokenRef(t.node.$value))
  const colorGroups = new Map<string, Token[]>()
  for (const t of rawColors) {
    const key = cleanPath(t).slice(0, -1).join('.')
    const bucket = colorGroups.get(key)
    if (bucket) bucket.push(t)
    else colorGroups.set(key, [t])
  }
  const palettes = [...colorGroups].filter(([, list]) => list.length >= 3)
  const singles = [...colorGroups].filter(([, list]) => list.length < 3).flatMap(([, list]) => list)

  return (
    <div className="flex flex-col gap-sm my-xs">
      <div className="flex flex-wrap items-center justify-between gap-sm">
        <div className="flex flex-col gap-3xs">
          <h3 className="text-label-md font-medium text-fg m-0">
            Global OKLCH 色票
          </h3>
          <span className="text-caption-md text-fg-subtle">點擊任一色票複製對應 CSS 變數</span>
        </div>
        <div className="flex flex-wrap items-center gap-xs max-w-full">
          <span className="text-caption-md text-fg-subtle">對比顯示：</span>
          <div className="max-w-full overflow-x-auto">
            <ToggleButtonGroup
              aria-label="色票對比文字顯示"
              selectionMode="single"
              disallowEmptySelection
              value={[contrastMode]}
              onValueChange={(keys) => {
                const next = keys[0]
                if (next === 'lc-white' || next === 'lc-black' || next === 'wcag-white' || next === 'none') {
                  setContrastMode(next)
                }
              }}
            >
              {CONTRAST_MODES.map(([mode, label]) => (
                <ToggleButton key={mode} id={mode} size="xs" variant="solid" color="primary">
                  {label}
                </ToggleButton>
              ))}
            </ToggleButtonGroup>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-xs">
        {palettes.map(([key, list]) => {
          const scaleName = key.split('.').at(-1) ?? key
          const firstStep = list.at(0)?.path.at(-1) ?? '100'
          const lastStep = list.at(-1)?.path.at(-1) ?? '1200'
          return (
            <div
              key={key}
              className="bg-layer-2 border border-default rounded-xs p-sm flex flex-col gap-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-xs sm:gap-sm">
                <strong className="text-label-sm text-fg">{scaleName}</strong>
                <code className="text-mono-xs text-fg-subtle break-all">
                  --pd-global-color-{scaleName.replace(/([A-Z])/g, '-$1').toLowerCase()}-{`{${firstStep}..${lastStep}}`}
                </code>
              </div>
              <div
                className="grid gap-3xs overflow-x-auto"
                style={{ gridTemplateColumns: `repeat(${list.length}, minmax(60px, 1fr))` }}
              >
                {list.map((t) => {
                  const value = val(t.id)
                  const hex = colorValueToHex(value)
                  const [L, C, H] = colorValueToOklch(value)
                  const lcWhite = Math.abs(calculateAPCA(value, '#ffffff'))
                  const lcBlack = Math.abs(calculateAPCA(value, '#000000'))
                  const ratio = calculateContrast(value, '#ffffff')
                  const contrastLabel =
                    contrastMode === 'lc-white'
                      ? `Lc ${lcWhite.toFixed(0)}`
                      : contrastMode === 'lc-black'
                        ? `Lc ${lcBlack.toFixed(0)}`
                        : contrastMode === 'wcag-white'
                          ? `${ratio.toFixed(2)}:1`
                          : null

                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => void copyTokenText(cssVarExpr(t.id))}
                      aria-label={`Copy ${cssVarExpr(t.id)}`}
                      title={`${cssVarExpr(t.id)}\nOKLCH: ${L.toFixed(3)} ${C.toFixed(3)} ${Math.round(H)}\nHEX: ${hex}\nAPCA vs #fff: Lc ${lcWhite.toFixed(1)} (${ratio.toFixed(2)}:1) · vs #000: Lc ${lcBlack.toFixed(1)}`}
                      style={{
                        background: v(t.id),
                        color: pickReadableTextColor(value)
                      }}
                      className="flex flex-col justify-between min-h-16 p-2xs rounded-2xs border-sm border-black/10 text-left cursor-pointer transition-transform hover:-translate-y-1px text-mono-xs leading-tight"
                    >
                      <span className="font-semibold tabular-nums">{t.path.at(-1)}</span>
                      <span className="opacity-90 truncate text-11px">{hex}</span>
                      {contrastLabel && <span className="opacity-75 text-10px tabular-nums">{contrastLabel}</span>}
                    </button>
                  )
                })}
              </div>
            </div>
          )
        })}

        {singles.length > 0 && (
          <div className="bg-layer-2 border border-default rounded-xs p-sm flex flex-col gap-xs">
            <strong className="text-label-sm text-fg">基礎純色</strong>
            <div className="flex flex-wrap gap-xs">
              {singles.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => void copyTokenText(cssVarExpr(t.id))}
                  title={`點擊複製 ${cssVarExpr(t.id)}`}
                  style={{
                    background: v(t.id),
                    color: pickReadableTextColor(val(t.id))
                  }}
                  className="flex flex-col items-start px-sm py-xs rounded-2xs border-sm border-default cursor-pointer text-mono-xs transition-transform hover:-translate-y-1px"
                >
                  <strong>{displayPath(t)}</strong>
                  <span className="opacity-85">{formatTokenValue('color', val(t.id))}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

const CHECKER_BG_STYLE = {
  backgroundImage:
    'linear-gradient(45deg, var(--pd-system-color-bg-layer-2) 25%, transparent 25%), ' +
    'linear-gradient(-45deg, var(--pd-system-color-bg-layer-2) 25%, transparent 25%), ' +
    'linear-gradient(45deg, transparent 75%, var(--pd-system-color-bg-layer-2) 75%), ' +
    'linear-gradient(-45deg, transparent 75%, var(--pd-system-color-bg-layer-2) 75%)',
  backgroundSize: '12px 12px',
  backgroundPosition: '0 0, 0 6px, 6px -6px, -6px 0'
} as const

export function OpacityTokensDemo() {
  const { displayPath, inFile, isSystem, leafName, val, v } = useTokenCatalogData()
  const opacityTokens = inFile('opacity').filter((t) => t.type === 'number')
  const sysOpacity = opacityTokens.filter(isSystem)
  const globalOpacity = opacityTokens.filter((t) => !isSystem(t))

  if (opacityTokens.length === 0) return null

  return (
    <div className="flex flex-col gap-md my-xs">
      {sysOpacity.length > 0 && (
        <TokenSpecTable
          title="System · 語意透明度"
          description="用於停用狀態、互動疊加層、焦點光暈與背景遮罩（部分隨深淺主題自適應）。"
          columns={[
            { key: 'token', header: 'Token', className: 'w-44' },
            { key: 'value', header: '數值', className: 'w-24' },
            { key: 'ref', header: '參照', className: 'w-48' },
            { key: 'role', header: '用途說明' },
            { key: 'example', header: '視覺預覽', className: 'w-44' }
          ]}
        >
          {sysOpacity.map((t) => {
            const key = leafName(t)
            const rawVal = val(t.id)
            const pct = typeof rawVal === 'number' ? `${Math.round(rawVal * 100)}%` : String(rawVal ?? '')
            return (
              <TokenSpecRow key={t.id}>
                <TokenSpecCell>
                  <TokenCodeChip tokenId={t.id} label={displayPath(t)} />
                </TokenSpecCell>
                <TokenSpecCell className="text-mono-xs tabular-nums text-fg-muted whitespace-nowrap">
                  {String(rawVal ?? '')} ({pct})
                </TokenSpecCell>
                <TokenSpecCell className="text-mono-xs text-fg-subtle whitespace-nowrap">
                  {parseTokenRef(t.node.$value)?.replace(/^pd\.global\./, '') ?? '—'}
                </TokenSpecCell>
                <TokenSpecCell className="text-body-sm text-fg-muted">
                  {OPACITY_ROLE_LABELS[key] ?? '—'}
                </TokenSpecCell>
                <TokenSpecCell>
                  <div
                    style={CHECKER_BG_STYLE}
                    className="h-6 w-full rounded-2xs border-sm border-default overflow-hidden"
                  >
                    <div
                      className="w-full h-full bg-primary-solid"
                      style={{ opacity: v(t.id) }}
                    />
                  </div>
                </TokenSpecCell>
              </TokenSpecRow>
            )
          })}
        </TokenSpecTable>
      )}

      {globalOpacity.length > 0 && (
        <TokenSpecTable
          title="Global · 透明度原始尺度"
          columns={[
            { key: 'token', header: 'Token', className: 'w-44' },
            { key: 'value', header: '數值', className: 'w-24' },
            { key: 'percent', header: '百分比', className: 'w-24' },
            { key: 'example', header: '視覺預覽' }
          ]}
        >
          {globalOpacity.map((t) => {
            const rawVal = val(t.id)
            const pct = typeof rawVal === 'number' ? `${Math.round(rawVal * 100)}%` : ''
            return (
              <TokenSpecRow key={t.id}>
                <TokenSpecCell>
                  <TokenCodeChip tokenId={t.id} label={displayPath(t)} />
                </TokenSpecCell>
                <TokenSpecCell className="text-mono-xs tabular-nums text-fg-muted">
                  {String(rawVal ?? '')}
                </TokenSpecCell>
                <TokenSpecCell className="text-mono-xs tabular-nums text-fg-subtle">
                  {pct}
                </TokenSpecCell>
                <TokenSpecCell>
                  <div
                    style={CHECKER_BG_STYLE}
                    className="h-5 w-full rounded-2xs border-sm border-default overflow-hidden"
                  >
                    <div
                      className="w-full h-full bg-primary-solid"
                      style={{ opacity: v(t.id) }}
                    />
                  </div>
                </TokenSpecCell>
              </TokenSpecRow>
            )
          })}
        </TokenSpecTable>
      )}
    </div>
  )
}

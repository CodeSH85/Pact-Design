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
  hover: '懸停疊加層透明度',
  focus: '焦點疊加層透明度',
  pressed: '按下疊加層透明度',
  halo: '焦點光暈透明度（依主題自適應）',
  scrim: '互動視窗與抽屜背景遮罩（依主題自適應）'
}

function useSemanticColorPairs() {
  const data = useTokenCatalogData()
  const { byType, tokens, leafName } = data

  const pairs: SemanticColorPair[] = byType('color')
    .filter((t) => t.path[1] === 'system' && t.path[2] === 'color' && t.path.length === 5 && t.path[4] === '$root')
    .map((t): SemanticColorPair | null => {
      const name = t.path[3]
      if (!name || name.startsWith('on-')) return null
      const on = tokens.get(`pd.system.color.on-${name}.$root`)
      if (!on) return null
      return {
        bg: t,
        on,
        hover: tokens.get(`pd.system.color.${name}.strong`),
        active: tokens.get(`pd.system.color.${name}.stronger`),
        subtle: tokens.get(`pd.system.color.${name}.subtle`),
        onSubtle: tokens.get(`pd.system.color.on-${name}.subtle`),
        text: tokens.get(`pd.system.color.${name}.text.$root`),
        border: tokens.get(`pd.system.color.${name}.border.$root`),
        borderStrong: tokens.get(`pd.system.color.${name}.border.strong`)
      }
    })
    .filter((p): p is SemanticColorPair => p !== null)

  const pairFor = (name: string): SemanticColorPair | undefined =>
    pairs.find((p) => leafName(p.bg) === name)

  return { ...data, pairs, pairFor }
}

export function ColorSurfaceDemo() {
  const { byType, cleanPath, displayPath, leafName, pick, val, v, pairs, pairFor } = useSemanticColorPairs()

  const bgBaseId = pick('pd.system.color.surface.base')
  const bgL1Id = pick('pd.system.color.surface.layer-1.$root')
  const bgL1SelectedId = pick('pd.system.color.surface.layer-1.selected.$root', 'pd.system.color.surface.layer-2.$root')
  const bgL2Id = pick('pd.system.color.surface.layer-2.$root')
  const bgElevId = pick('pd.system.color.surface.elevated')
  const bgHoverId = pick('pd.system.color.surface.layer-2.hover', 'pd.system.color.surface.hover')
  const bgSelectedId = pick('pd.system.color.surface.layer-2.selected.$root', 'pd.system.color.surface.selected.$root')
  const txtPrimaryId = pick('pd.system.color.fg.$root')

  const bgTokens = byType('color').filter((t) => t.path[1] === 'system' && t.path[2] === 'color' && t.path[3] === 'surface')
  const isInteractiveBg = (t: Token): boolean => {
    const tail = cleanPath(t).slice(4)
    return tail.some((seg) => seg === 'hover' || seg === 'active' || seg === 'selected')
  }
  const bgLayerTokens = bgTokens.filter((t) => !isInteractiveBg(t))
  const bgInteractiveTokens = bgTokens.filter((t) => isInteractiveBg(t))

  const copyId = (id?: string) => {
    if (id) void copyTokenText(cssVarExpr(id))
  }

  const renderBadge = (p: SemanticColorPair | undefined) => {
    if (!p) return null
    const name = leafName(p.bg)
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
            onClick={() => copyId(bgL1Id)}
            title={bgL1Id ? `點擊複製 ${cssVarExpr(bgL1Id)}` : undefined}
            className="flex flex-wrap items-center justify-between gap-xs sm:gap-sm px-sm py-xs bg-layer-1 border-b border-default cursor-pointer"
          >
            <div className="flex items-center gap-xs">
              <span className="inline-flex items-center justify-center w-5 h-5 rounded-2xs bg-primary text-on-primary text-label-xs font-bold shrink-0">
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
            <code className="text-mono-xs px-2xs py-3xs rounded-2xs bg-layer-2 text-fg-subtle border-sm border-subtle truncate max-w-full">
              surface.layer-1 ({formatTokenValue('color', val(bgL1Id))})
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
                <code className="text-mono-xs text-fg-subtle">layer-1</code>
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
                  surface.base ({formatTokenValue('color', val(bgBaseId))})
                </code>
              </div>

              {/* Layer 2 Content Panel */}
              <div
                onClick={(e) => {
                  e.stopPropagation()
                  copyId(bgL2Id)
                }}
                title={bgL2Id ? `點擊複製 ${cssVarExpr(bgL2Id)}` : undefined}
                className="bg-layer-2 rounded-xs border-sm border-default p-sm sm:p-md flex flex-col gap-sm cursor-pointer"
              >
                <div className="flex flex-wrap items-center justify-between gap-xs pb-2xs border-b border-default">
                  <div>
                    <strong className="text-label-sm text-fg">
                      主要內容面板 Primary Content Panel
                    </strong>
                    <div className="text-caption-md text-fg-subtle">
                      放置於 surface.base 之上，採用清晰的 surface.layer-2 承載密集資訊。
                    </div>
                  </div>
                  <code className="text-mono-xs px-2xs py-3xs rounded-2xs bg-layer-1 text-fg-subtle border-sm border-subtle">
                    surface.layer-2 ({formatTokenValue('color', val(bgL2Id))})
                  </code>
                </div>

                {/* Elevated Floating Popover */}
                <div
                  onClick={(e) => {
                    e.stopPropagation()
                    copyId(bgElevId)
                  }}
                  title={bgElevId ? `點擊複製 ${cssVarExpr(bgElevId)}` : undefined}
                  className="bg-elevated shadow-elevation-md border-sm border-default rounded-xs p-sm flex flex-col gap-2xs cursor-pointer"
                >
                  <div className="flex flex-wrap items-center justify-between gap-xs">
                    <strong className="text-label-sm text-fg">
                      浮動操作面板 Contextual Popover
                    </strong>
                    <code className="text-mono-xs px-2xs py-3xs rounded-2xs bg-layer-1 text-fg-subtle border-sm border-subtle">
                      surface.elevated + elevation.md
                    </code>
                  </div>
                  <div className="text-caption-md text-fg-subtle">
                    表面亮度為 {formatTokenValue('color', val(bgElevId))}，透過陰影與邊框拉開空間層次。
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Background Layer Swatches */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-xs">
        {bgLayerTokens.map((t) => {
          const last = leafName(t)
          const isElevated = last.includes('elevated')
          const isBackdrop = last === 'backdrop'
          const fg = pickReadableTextColor(val(t.id))
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => copyId(t.id)}
              title={`點擊複製 ${cssVarExpr(t.id)}`}
              style={{ background: v(t.id), color: fg }}
              className={`flex flex-col items-start gap-3xs p-sm rounded-xs border-sm border-default text-left cursor-pointer transition-transform hover:-translate-y-1px ${isElevated ? 'shadow-elevation-md' : ''}`}
            >
              <strong className="text-label-sm">{displayPath(t)}</strong>
              <span className="text-mono-xs opacity-85">
                {formatTokenValue('color', val(t.id))} → {parseTokenRef(t.node.$value) ?? '自訂值'}
              </span>
              {isElevated && (
                <span className="text-mono-xs px-2xs py-3xs rounded-2xs bg-layer-1 text-fg border-sm border-subtle">
                  + elevation.md
                </span>
              )}
              {isBackdrop && (
                <span className="text-mono-xs px-2xs py-3xs rounded-2xs bg-layer-1 text-fg border-sm border-subtle">
                  Modal / Drawer Scrim
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* Interactive Surface States */}
      {bgInteractiveTokens.length > 0 && (
        <div className="flex flex-col gap-xs pt-xs">
          <h3 className="text-label-md font-medium text-fg m-0">
            互動表面狀態（Interactive Surface States）
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-xs">
            {bgInteractiveTokens.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => copyId(t.id)}
                title={`點擊複製 ${cssVarExpr(t.id)}`}
                style={{ background: v(t.id) }}
                className="flex flex-col items-start gap-3xs p-sm rounded-xs border-sm border-default text-fg text-left cursor-pointer transition-transform hover:-translate-y-1px"
              >
                <strong className="text-label-sm">{displayPath(t)}</strong>
                <span className="text-mono-xs text-fg-subtle">
                  {formatTokenValue('color', val(t.id))} → {parseTokenRef(t.node.$value) ?? '自訂值'}
                </span>
                {txtPrimaryId && (
                  <ContrastBadge txtVal={val(txtPrimaryId)} bgVal={val(t.id)} />
                )}
              </button>
            ))}
          </div>

          {pairs.length > 0 && (
            <div className="rounded-xs border-sm border-default bg-layer-2 overflow-x-auto">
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
                  className="grid grid-cols-[8rem_1fr_7rem_6rem_8rem] items-center gap-sm px-sm py-2xs border-b border-subtle bg-layer-2 hover:bg-layer-2-hover active:bg-layer-2-active text-body-sm text-fg cursor-pointer"
                >
                  <span className="text-mono-xs">ID-8042-A</span>
                  <span>Core API Gateway</span>
                  <span className="tabular-nums text-right">12.05 ms</span>
                  <span>{renderBadge(pairFor('success'))}</span>
                  <code className="text-mono-xs text-fg-subtle">layer-2 → hover</code>
                </div>
                <div
                  onClick={() => copyId(bgSelectedId)}
                  className="grid grid-cols-[8rem_1fr_7rem_6rem_8rem] items-center gap-sm px-sm py-2xs border-b border-subtle bg-layer-2-selected hover:bg-layer-2-selected-hover text-body-sm text-fg cursor-pointer"
                >
                  <span className="text-mono-xs">ID-8049-B</span>
                  <strong>已選取項目：Auth Token Service</strong>
                  <span className="tabular-nums text-right">108.40 ms</span>
                  <span>{renderBadge(pairFor('primary'))}</span>
                  <code className="text-mono-xs text-fg-subtle">selected → hover</code>
                </div>
                <div
                  onClick={() => copyId(bgHoverId)}
                  className="grid grid-cols-[8rem_1fr_7rem_6rem_8rem] items-center gap-sm px-sm py-2xs bg-layer-2 hover:bg-layer-2-hover active:bg-layer-2-active text-body-sm text-fg cursor-pointer"
                >
                  <span className="text-mono-xs">ID-8053-C</span>
                  <span>Batch Sync Worker</span>
                  <span className="tabular-nums text-right">9.10 ms</span>
                  <span>{renderBadge(pairFor('warning'))}</span>
                  <code className="text-mono-xs text-fg-subtle">layer-2 → hover</code>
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
  const { byType, displayPath, pick, val, v } = useTokenCatalogData()
  const bgL2Id = pick('pd.system.color.surface.layer-2.$root')
  const textTokens = byType('color').filter((t) => t.path[1] === 'system' && t.path[2] === 'color' && t.path[3] === 'fg')
  const borderColorTokens = byType('color').filter((t) => t.path[1] === 'system' && t.path[2] === 'color' && t.path[3] === 'border')

  if (textTokens.length === 0 && borderColorTokens.length === 0) return null

  return (
    <div className="flex flex-col gap-xs my-xs">
      <div className="flex flex-wrap items-center justify-between gap-xs sm:gap-sm">
        <h3 className="text-label-md font-medium text-fg m-0">
          文字與邊框語意色（Layer-2 背景 APCA Lc 對比）
        </h3>
        <span className="text-caption-md text-fg-subtle">點擊卡片複製 CSS 變數</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-xs">
        {textTokens.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => void copyTokenText(cssVarExpr(t.id))}
            title={`點擊複製 ${cssVarExpr(t.id)}`}
            style={{ color: v(t.id) }}
            className="flex flex-col items-start gap-3xs p-sm rounded-xs bg-layer-2 border-sm border-default text-left cursor-pointer transition-transform hover:-translate-y-1px"
          >
            <strong className="text-label-sm">{displayPath(t)}</strong>
            <span className="text-mono-xs opacity-85">
              {formatTokenValue('color', val(t.id))} → {parseTokenRef(t.node.$value) ?? '自訂值'}
            </span>
            {bgL2Id && <ContrastBadge txtVal={val(t.id)} bgVal={val(bgL2Id)} />}
          </button>
        ))}
        {borderColorTokens.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => void copyTokenText(cssVarExpr(t.id))}
            title={`點擊複製 ${cssVarExpr(t.id)}`}
            style={{ borderColor: v(t.id), borderWidth: '2px' }}
            className="flex flex-col items-start gap-3xs p-sm rounded-xs bg-layer-2 border-solid text-fg text-left cursor-pointer transition-transform hover:-translate-y-1px"
          >
            <strong className="text-label-sm">{displayPath(t)}</strong>
            <span className="text-mono-xs text-fg-subtle">
              {formatTokenValue('color', val(t.id))} → {parseTokenRef(t.node.$value) ?? '自訂值'}
            </span>
            {bgL2Id && <ContrastBadge txtVal={val(t.id)} bgVal={val(bgL2Id)} />}
          </button>
        ))}
      </div>
    </div>
  )
}

export function ColorSemanticDemo() {
  const { leafName, pick, val, v, pairs } = useSemanticColorPairs()
  const bgL1Id = pick('pd.system.color.surface.layer-1.$root')

  if (pairs.length === 0) return null

  return (
    <div className="flex flex-col gap-md my-xs">
      {/* Solid Semantic Roles */}
      <div className="flex flex-col gap-xs">
        <div className="flex flex-wrap items-center justify-between gap-xs sm:gap-sm">
          <h3 className="text-label-md font-medium text-fg m-0">
            實心語意與互動狀態（Solid Semantic Roles · Strong / Stronger）
          </h3>
          <span className="text-caption-md text-fg-subtle">點擊卡片或狀態標籤複製變數</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-xs">
          {pairs.map(({ bg, on, hover, active }) => (
            <div
              key={bg.id}
              onClick={() => void copyTokenText(cssVarExpr(bg.id))}
              title={`點擊複製 ${cssVarExpr(bg.id)}`}
              style={{ background: v(bg.id), color: v(on.id) }}
              className="flex flex-col gap-2xs p-sm rounded-xs border-sm border-default cursor-pointer transition-transform hover:-translate-y-1px"
            >
              <strong className="text-label-md">{leafName(bg)}</strong>
              <span className="text-mono-xs opacity-90">
                {formatTokenValue('color', val(bg.id))} → {parseTokenRef(bg.node.$value) ?? '自訂值'}
              </span>
              <span
                onClick={(e) => {
                  e.stopPropagation()
                  void copyTokenText(cssVarExpr(on.id))
                }}
                title={`點擊複製 ${cssVarExpr(on.id)}`}
                className="text-mono-xs opacity-90 underline decoration-dotted w-fit"
              >
                on-{leafName(bg)} → {parseTokenRef(on.node.$value) ?? formatTokenValue('color', val(on.id))}
              </span>
              {(hover || active) && (
                <div className="flex flex-wrap gap-2xs pt-3xs">
                  {hover && (
                    <span
                      onClick={(e) => {
                        e.stopPropagation()
                        void copyTokenText(cssVarExpr(hover.id))
                      }}
                      title={`點擊複製 ${cssVarExpr(hover.id)}`}
                      style={{ background: v(hover.id), color: v(on.id) }}
                      className="px-2xs py-3xs rounded-2xs text-mono-xs border-sm border-white/20"
                    >
                      strong · {(parseTokenRef(hover.node.$value) ?? '').split('.').at(-1)}
                    </span>
                  )}
                  {active && (
                    <span
                      onClick={(e) => {
                        e.stopPropagation()
                        void copyTokenText(cssVarExpr(active.id))
                      }}
                      title={`點擊複製 ${cssVarExpr(active.id)}`}
                      style={{ background: v(active.id), color: v(on.id) }}
                      className="px-2xs py-3xs rounded-2xs text-mono-xs border-sm border-white/20"
                    >
                      stronger · {(parseTokenRef(active.node.$value) ?? '').split('.').at(-1)}
                    </span>
                  )}
                </div>
              )}
              <ContrastBadge txtVal={val(on.id)} bgVal={val(bg.id)} />
            </div>
          ))}
        </div>
      </div>

      {/* Subtle Status Containers */}
      {pairs.some((p) => p.subtle && p.onSubtle) && (
        <div className="flex flex-col gap-xs">
          <h3 className="text-label-md font-medium text-fg m-0">
            柔和狀態容器（Subtle Status Containers · subtle / on-subtle / border）
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-xs">
            {pairs
              .filter((p): p is SemanticColorPair & { subtle: Token; onSubtle: Token } => Boolean(p.subtle && p.onSubtle))
              .map(({ bg, subtle, onSubtle, border }) => {
                const name = leafName(bg)
                return (
                  <div
                    key={subtle.id}
                    onClick={() => void copyTokenText(cssVarExpr(subtle.id))}
                    title={`點擊複製 ${cssVarExpr(subtle.id)}`}
                    style={{
                      background: v(subtle.id),
                      color: v(onSubtle.id),
                      borderColor: border ? v(border.id) : 'transparent',
                      borderWidth: '2px'
                    }}
                    className="flex flex-col gap-3xs p-sm rounded-xs border-solid cursor-pointer transition-transform hover:-translate-y-1px"
                  >
                    <strong className="text-label-md">{name}.subtle</strong>
                    <span className="text-mono-xs">
                      bg → {parseTokenRef(subtle.node.$value) ?? formatTokenValue('color', val(subtle.id))}
                    </span>
                    <span
                      onClick={(e) => {
                        e.stopPropagation()
                        void copyTokenText(cssVarExpr(onSubtle.id))
                      }}
                      title={`點擊複製 ${cssVarExpr(onSubtle.id)}`}
                      className="text-mono-xs underline decoration-dotted w-fit"
                    >
                      text → {parseTokenRef(onSubtle.node.$value) ?? formatTokenValue('color', val(onSubtle.id))}
                    </span>
                    {border && (
                      <span
                        onClick={(e) => {
                          e.stopPropagation()
                          void copyTokenText(cssVarExpr(border.id))
                        }}
                        title={`點擊複製 ${cssVarExpr(border.id)}`}
                        className="text-mono-xs underline decoration-dotted w-fit"
                      >
                        border → {parseTokenRef(border.node.$value) ?? formatTokenValue('color', val(border.id))}
                      </span>
                    )}
                    <ContrastBadge txtVal={val(onSubtle.id)} bgVal={val(subtle.id)} />
                  </div>
                )
              })}
          </div>
        </div>
      )}

      {/* Semantic Foreground Text & Strong Borders */}
      {pairs.some((p) => p.text) && (
        <div className="flex flex-col gap-xs">
          <h3 className="text-label-md font-medium text-fg m-0">
            語意前景文字與強調邊框（Semantic Text &amp; Border Strong on Layer-1）
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-xs">
            {pairs
              .filter((p): p is SemanticColorPair & { text: Token } => Boolean(p.text))
              .map(({ bg, text, borderStrong }) => {
                const name = leafName(bg)
                return (
                  <div
                    key={text.id}
                    onClick={() => void copyTokenText(cssVarExpr(text.id))}
                    title={`點擊複製 ${cssVarExpr(text.id)}`}
                    style={{
                      borderColor: borderStrong ? v(borderStrong.id) : undefined,
                      borderWidth: '2px'
                    }}
                    className="flex flex-col gap-3xs p-sm rounded-xs bg-layer-1 border-solid cursor-pointer transition-transform hover:-translate-y-1px"
                  >
                    <strong style={{ color: v(text.id) }} className="text-label-md">
                      {name}.text · Link &amp; Icon
                    </strong>
                    <span className="text-mono-xs text-fg-subtle">
                      text → {parseTokenRef(text.node.$value) ?? formatTokenValue('color', val(text.id))}
                    </span>
                    {borderStrong && (
                      <span
                        onClick={(e) => {
                          e.stopPropagation()
                          void copyTokenText(cssVarExpr(borderStrong.id))
                        }}
                        title={`點擊複製 ${cssVarExpr(borderStrong.id)}`}
                        className="text-mono-xs text-fg-subtle underline decoration-dotted w-fit"
                      >
                        border.strong → {parseTokenRef(borderStrong.node.$value) ?? formatTokenValue('color', val(borderStrong.id))}
                      </span>
                    )}
                    {bgL1Id && <ContrastBadge txtVal={val(text.id)} bgVal={val(bgL1Id)} />}
                  </div>
                )
              })}
          </div>
        </div>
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
            Global 12 階 OKLCH 色票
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
              selectedKeys={new Set([contrastMode])}
              onSelectionChange={(keys) => {
                const next = [...keys][0]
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
          return (
            <div
              key={key}
              className="bg-layer-2 border border-default rounded-xs p-sm flex flex-col gap-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-xs sm:gap-sm">
                <strong className="text-label-sm text-fg">{scaleName}</strong>
                <code className="text-mono-xs text-fg-subtle break-all">
                  --pd-global-color-{scaleName.replace(/([A-Z])/g, '-$1').toLowerCase()}-{'{100..1200}'}
                </code>
              </div>
              <div className="grid grid-cols-[repeat(12,minmax(60px,1fr))] gap-3xs overflow-x-auto">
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
    'linear-gradient(45deg, var(--pd-system-color-surface-layer-2) 25%, transparent 25%), ' +
    'linear-gradient(-45deg, var(--pd-system-color-surface-layer-2) 25%, transparent 25%), ' +
    'linear-gradient(45deg, transparent 75%, var(--pd-system-color-surface-layer-2) 75%), ' +
    'linear-gradient(-45deg, transparent 75%, var(--pd-system-color-surface-layer-2) 75%)',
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
                      className="w-full h-full bg-primary"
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
                      className="w-full h-full bg-primary"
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

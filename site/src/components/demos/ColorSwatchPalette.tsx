import { useState } from 'react'
import { colorValueToHex, colorValueToOklch } from '@pact-design/tokens/utils/color.js'
import { calculateAPCA, calculateContrast, pickReadableTextColor } from '@pact-design/tokens/utils/contrast.js'
import { parseTokenRef } from '@pact-design/tokens/utils/token.js'
import { ToggleButton, ToggleButtonGroup } from '@pact-design/react'
import type { ContrastMode, Token, TokenValue } from '../../types/tokens'
import { copyTokenText, cssVarExpr, useTokenCatalogData } from './token-showcase-shared'

export interface ColorSwatchScaleGroup {
  id: string
  name: string
  tokens: ReadonlyArray<Token>
}

const CONTRAST_MODES: ReadonlyArray<readonly [ContrastMode, string]> = [
  ['lc-white', 'APCA vs #fff'],
  ['lc-black', 'APCA vs #000'],
  ['wcag-white', 'WCAG vs #fff'],
  ['none', '隱藏對比值']
]

function isContrastMode(value: unknown): value is ContrastMode {
  return value === 'lc-white' || value === 'lc-black' || value === 'wcag-white' || value === 'none'
}

function shortColorRef(value: unknown): string | undefined {
  return parseTokenRef(value)?.replace(/^pd\.(system|global)\.color\./, '')
}

function formatContrastLabel(
  mode: ContrastMode,
  lcWhite: number,
  lcBlack: number,
  ratio: number
): string | null {
  switch (mode) {
    case 'lc-white':
      return `Lc ${lcWhite.toFixed(0)}`
    case 'lc-black':
      return `Lc ${lcBlack.toFixed(0)}`
    case 'wcag-white':
      return `${ratio.toFixed(2)}:1`
    case 'none':
      return null
  }
}

export function groupTokensByParent(
  tokens: ReadonlyArray<Token>,
  cleanPath: (token: Token) => string[]
): ColorSwatchScaleGroup[] {
  const groups = new Map<string, ColorSwatchScaleGroup>()

  for (const token of tokens) {
    const parentSegments = cleanPath(token).slice(0, -1)
    const id = parentSegments.join('.')
    const existing = groups.get(id)
    if (existing) {
      ;(existing.tokens as Token[]).push(token)
    } else {
      groups.set(id, {
        id,
        name: parentSegments.at(-1) ?? id,
        tokens: [token]
      })
    }
  }

  return [...groups.values()]
}

export interface ContrastModeToggleProps {
  value: ContrastMode
  onChange: (mode: ContrastMode) => void
}

export function ContrastModeToggle({ value, onChange }: ContrastModeToggleProps) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-sm">
      <div className="max-w-full overflow-x-auto">
        <ToggleButtonGroup
          aria-label="色票對比文字顯示"
          selectionMode="single"
          disallowEmptySelection
          value={[value]}
          onValueChange={(keys) => {
            const next = keys[0]
            if (isContrastMode(next)) onChange(next)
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
  )
}

export interface ColorSwatchProps {
  token: Token
  label: string
  value: TokenValue | undefined
  cssColor: string
  contrastMode: ContrastMode
  className?: string
}

export function ColorSwatch({
  token,
  label,
  value,
  cssColor,
  contrastMode,
  className
}: ColorSwatchProps) {
  const cssVar = cssVarExpr(token.id)
  const hex = colorValueToHex(value)
  const [L, C, H] = colorValueToOklch(value)
  const lcWhite = Math.abs(calculateAPCA(value, '#ffffff'))
  const lcBlack = Math.abs(calculateAPCA(value, '#000000'))
  const ratio = calculateContrast(value, '#ffffff')
  const contrastLabel = formatContrastLabel(contrastMode, lcWhite, lcBlack, ratio)
  const ref = shortColorRef(token.node.$value)

  const tooltipLines = [
    cssVar,
    ...(ref ? [`Ref: ${ref}`] : []),
    `OKLCH: ${L.toFixed(3)} ${C.toFixed(3)} ${Math.round(H)}`,
    `HEX: ${hex}`,
    `APCA vs #fff: Lc ${lcWhite.toFixed(1)} (${ratio.toFixed(2)}:1) · vs #000: Lc ${lcBlack.toFixed(1)}`
  ]

  return (
    <button
      type="button"
      onClick={() => void copyTokenText(cssVar)}
      aria-label={`Copy ${cssVar}`}
      title={tooltipLines.join('\n')}
      style={{
        background: cssColor,
        color: pickReadableTextColor(value)
      }}
      className={[
        'flex flex-col justify-between min-h-16 p-2xs rounded-2xs border-sm border-black/10 text-left cursor-pointer transition-transform hover:-translate-y-1px text-mono-xs leading-tight',
        className
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <span className="font-semibold tabular-nums truncate">{label}</span>
      <span className="opacity-90 truncate text-11px">{hex}</span>
      {contrastLabel && <span className="opacity-75 text-10px tabular-nums">{contrastLabel}</span>}
    </button>
  )
}

export interface ColorSwatchScaleProps {
  name: string
  tokens: ReadonlyArray<Token>
  contrastMode: ContrastMode
  getValue: (id: string) => TokenValue | undefined
  getCssVar: (id: string) => string
  getLabel: (token: Token) => string
  layout: 'grid' | 'wrap'
}

export function ColorSwatchScale({
  name,
  tokens,
  contrastMode,
  getValue,
  getCssVar,
  getLabel,
  layout
}: ColorSwatchScaleProps) {
  if (tokens.length === 0) return null

  const isWrap = layout === 'wrap'

  return (
    <div className="bg-layer-2 border border-default rounded-xs p-sm flex flex-col gap-xs min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-xs sm:gap-sm">
        <strong className="text-label-sm text-fg">{name}</strong>
      </div>
      <div
        className={isWrap ? 'flex flex-wrap gap-xs' : 'grid gap-3xs overflow-x-auto'}
        style={
          isWrap
            ? undefined
            : { gridTemplateColumns: `repeat(${tokens.length}, minmax(64px, 1fr))` }
        }
      >
        {tokens.map((token) => (
          <ColorSwatch
            key={token.id}
            token={token}
            label={getLabel(token)}
            value={getValue(token.id)}
            cssColor={getCssVar(token.id)}
            contrastMode={contrastMode}
            className={isWrap ? 'min-w-28 border-default' : undefined}
          />
        ))}
      </div>
    </div>
  )
}

export interface ColorPaletteShowcaseProps {
  scales: ReadonlyArray<ColorSwatchScaleGroup>
  singles?: {
    name: string
    tokens: ReadonlyArray<Token>
  }
  showContrastToggle?: boolean
  defaultContrastMode?: ContrastMode
}

export function ColorPaletteShowcase({
  scales,
  singles,
  showContrastToggle = true,
  defaultContrastMode = 'lc-white'
}: ColorPaletteShowcaseProps) {
  const { cleanPath, val, v } = useTokenCatalogData()
  const [contrastMode, setContrastMode] = useState<ContrastMode>(defaultContrastMode)

  const hasSingles = Boolean(singles && singles.tokens.length > 0)
  if (scales.length === 0 && !hasSingles) return null

  const getStepLabel = (token: Token) => cleanPath(token).at(-1) ?? token.id

  return (
    <div className="flex flex-col gap-sm my-xs min-w-0">
      {showContrastToggle && (
        <ContrastModeToggle value={contrastMode} onChange={setContrastMode} />
      )}

      <div className="flex flex-col gap-xs min-w-0">
        {scales.map((scale) => (
          <ColorSwatchScale
            key={scale.id}
            name={scale.name}
            tokens={scale.tokens}
            contrastMode={contrastMode}
            getValue={val}
            getCssVar={v}
            getLabel={getStepLabel}
            layout="grid"
          />
        ))}

        {singles && singles.tokens.length > 0 && (
          <ColorSwatchScale
            name={singles.name}
            tokens={singles.tokens}
            contrastMode={contrastMode}
            getValue={val}
            getCssVar={v}
            getLabel={getStepLabel}
            layout="wrap"
          />
        )}
      </div>
    </div>
  )
}

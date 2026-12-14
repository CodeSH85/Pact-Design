import { useState, type CSSProperties } from 'react'
import { calculateAPCA } from '@pact-design/tokens/utils/contrast.js'
import { dimensionToCss } from '@pact-design/tokens/utils/token.js'
import type { PreviewTokenRow } from '../../utils/token-previewer'
import type { ThemeMode, TokenValue } from '../../types/tokens'

const CHECKER_BG_STYLE: CSSProperties = {
  backgroundImage:
    'linear-gradient(45deg, var(--pd-system-color-bg-layer-2) 25%, transparent 25%), ' +
    'linear-gradient(-45deg, var(--pd-system-color-bg-layer-2) 25%, transparent 25%), ' +
    'linear-gradient(45deg, transparent 75%, var(--pd-system-color-bg-layer-2) 75%), ' +
    'linear-gradient(-45deg, transparent 75%, var(--pd-system-color-bg-layer-2) 75%)',
  backgroundSize: '8px 8px',
  backgroundPosition: '0 0, 0 4px, 4px -4px, -4px 0'
}

function MotionSample({ css, isDuration }: { css: string; isDuration: boolean }) {
  const [active, setActive] = useState(false)

  return (
    <button
      type="button"
      onMouseEnter={() => setActive(true)}
      onMouseLeave={() => setActive(false)}
      onClick={() => setActive((prev) => !prev)}
      aria-label="預覽動態效果"
      title="Hover 或點擊預覽動態"
      className="relative w-12 h-5 rounded-full bg-layer-2 border border-default p-2px flex items-center cursor-pointer overflow-hidden"
    >
      <span
        className="w-3.5 h-3.5 rounded-full bg-primary-solid block"
        style={{
          transform: active ? 'translateX(26px)' : 'translateX(0)',
          transitionProperty: 'transform',
          transitionDuration: isDuration ? css : '320ms',
          transitionTimingFunction: isDuration ? 'var(--pd-system-motion-easing, ease)' : css
        }}
      />
    </button>
  )
}

export interface TokenSampleCellProps {
  row: PreviewTokenRow
  theme: ThemeMode
}

export function TokenSampleCell({ row, theme }: TokenSampleCellProps) {
  const { sampleKind, resolvedCss, resolvedValue, resolvedHex, resolvedAlpha, resolvedPx } = row

  if (sampleKind === 'none') {
    return <span className="text-fg-subtle text-caption-sm">—</span>
  }

  if (sampleKind === 'color-fg') {
    const surfaceRef = theme === 'dark' ? '#181818' : '#ffffff'
    const lcOnSurface = resolvedValue ? Math.abs(calculateAPCA(resolvedValue, surfaceRef)) : 90
    const needsContrastPill = lcOnSurface < 30

    return (
      <span
        style={{
          color: resolvedCss,
          backgroundColor: needsContrastPill
            ? (theme === 'dark' ? '#f4f4f4' : '#202020')
            : undefined
        }}
        className={`inline-flex items-center justify-center w-7 h-7 rounded-xs text-label-md font-semibold select-none ${
          needsContrastPill ? 'border border-default' : ''
        }`}
        title={resolvedHex ?? resolvedCss}
      >
        Aa
      </span>
    )
  }

  if (sampleKind === 'color-border') {
    return (
      <span
        className="inline-block w-6 h-6 rounded-xs bg-base"
        style={{ border: `2px solid ${resolvedCss}` }}
        title={resolvedHex ?? resolvedCss}
      />
    )
  }

  if (sampleKind === 'color-bg') {
    const isTranslucent = resolvedAlpha !== undefined && resolvedAlpha < 1
    return (
      <span
        style={isTranslucent ? CHECKER_BG_STYLE : undefined}
        className="inline-block w-6 h-6 rounded-xs border border-default overflow-hidden shrink-0"
        title={resolvedHex ?? resolvedCss}
      >
        <span
          className="block w-full h-full"
          style={{ backgroundColor: resolvedCss }}
        />
      </span>
    )
  }

  if (sampleKind === 'typography' && resolvedValue && typeof resolvedValue === 'object' && !Array.isArray(resolvedValue)) {
    const t = resolvedValue as Record<string, TokenValue>
    const fontFamily = Array.isArray(t.fontFamily) ? t.fontFamily.join(', ') : String(t.fontFamily ?? '')
    return (
      <span
        style={{
          fontFamily,
          fontSize: `min(${dimensionToCss(t.fontSize)}, 1.75rem)`,
          fontWeight: Number(t.fontWeight ?? 400),
          lineHeight: Number(t.lineHeight ?? 1.2),
          letterSpacing: dimensionToCss(t.letterSpacing)
        }}
        className="text-fg whitespace-nowrap block"
      >
        Aa
      </span>
    )
  }

  if (sampleKind === 'font-weight') {
    const label = row.path.at(-1) ?? 'Aa'
    return (
      <span
        style={{ fontWeight: Number(resolvedValue ?? 400) }}
        className="text-body-md text-fg whitespace-nowrap"
      >
        {label}
      </span>
    )
  }

  if (sampleKind === 'font-family') {
    return (
      <span
        style={{ fontFamily: resolvedCss }}
        className="text-body-sm text-fg whitespace-nowrap"
      >
        Ag 永 01
      </span>
    )
  }

  if (sampleKind === 'radius') {
    return (
      <span
        style={{ borderRadius: resolvedCss }}
        className="inline-block w-7 h-6 bg-layer-2 border-md border-primary-strong"
      />
    )
  }

  if (sampleKind === 'border-width') {
    const px = resolvedPx ?? 0
    return px > 0 ? (
      <span
        style={{ borderTopWidth: resolvedCss }}
        className="inline-block w-10 border-t-solid border-primary-strong"
      />
    ) : (
      <span className="text-mono-xs text-fg-subtle">0px</span>
    )
  }

  if (sampleKind === 'border-style') {
    return (
      <span
        style={{ borderStyle: resolvedCss, borderWidth: '2px' }}
        className="inline-block w-8 h-5 rounded-2xs bg-layer-2 border-primary-strong"
      />
    )
  }

  if (sampleKind === 'outline-offset') {
    return (
      <span className="inline-flex items-center justify-center p-1">
        <span
          style={{
            outline: '2px solid var(--pd-system-color-border-focus)',
            outlineOffset: resolvedCss
          }}
          className="inline-block w-6 h-4 rounded-2xs bg-layer-2 border border-default"
        />
      </span>
    )
  }

  if (sampleKind === 'spacing') {
    const px = Math.abs(resolvedPx ?? 0)
    if (px === 0) {
      return <span className="text-mono-xs text-fg-subtle">0</span>
    }
    const barW = Math.max(2, Math.min(48, px))
    return (
      <span
        style={{ width: `${barW}px` }}
        className={`inline-block h-3 rounded-2xs ${(resolvedPx ?? 0) < 0 ? 'bg-warning-solid' : 'bg-primary-solid'}`}
      />
    )
  }

  if (sampleKind === 'size') {
    const px = Math.abs(resolvedPx ?? 0)
    if (px <= 28) {
      const dim = Math.max(4, px)
      return (
        <span
          style={{ width: `${dim}px`, height: `${dim}px` }}
          className="inline-block rounded-2xs bg-primary-subtle border border-primary-strong"
        />
      )
    }
    const barW = Math.max(12, Math.min(48, Math.round((px / 672) * 48)))
    return (
      <span className="inline-flex items-center w-12 h-2 rounded-full bg-layer-2 overflow-hidden">
        <span style={{ width: `${barW}px` }} className="h-full rounded-full bg-primary-solid" />
      </span>
    )
  }

  if (sampleKind === 'layout') {
    const px = Math.abs(resolvedPx ?? 0)
    const pct = Math.max(14, Math.min(100, Math.round((px / 1536) * 100)))
    return (
      <span className="inline-flex items-center w-12 h-2 rounded-full bg-layer-2 overflow-hidden">
        <span style={{ width: `${pct}%` }} className="h-full rounded-full bg-primary-solid" />
      </span>
    )
  }

  if (sampleKind === 'shadow') {
    return (
      <span className="inline-flex items-center justify-center p-1">
        <span
          style={{ boxShadow: resolvedCss }}
          className="inline-block w-6 h-6 rounded-xs bg-elevated border border-subtle"
        />
      </span>
    )
  }

  if (sampleKind === 'opacity') {
    return (
      <span
        style={CHECKER_BG_STYLE}
        className="inline-block w-10 h-5 rounded-2xs border border-default overflow-hidden"
      >
        <span
          className="block w-full h-full bg-primary-solid"
          style={{ opacity: Number(resolvedValue ?? 1) }}
        />
      </span>
    )
  }

  if (sampleKind === 'duration' || sampleKind === 'easing') {
    return <MotionSample css={resolvedCss} isDuration={sampleKind === 'duration'} />
  }

  return null
}

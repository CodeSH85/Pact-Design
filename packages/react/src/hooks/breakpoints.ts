import globalLayoutJson from '@pact-design/tokens/global/layout.json' with { type: 'json' }
import systemLayoutJson from '@pact-design/tokens/system/layout.json' with { type: 'json' }

export type BreakpointKey = 'sm' | 'md' | 'lg' | 'xl' | '2xl'
export type ContainerKey = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl'

// Compile-time parity guards against @pact-design/tokens/system/layout.json
type AssertExact<A, B> = [A] extends [B] ? ([B] extends [A] ? true : never) : never
const _breakpointKeyParity: AssertExact<
  BreakpointKey,
  keyof typeof systemLayoutJson.pd.system.layout.breakpoint
> = true
const _containerKeyParity: AssertExact<
  ContainerKey,
  keyof typeof systemLayoutJson.pd.system.layout.container
> = true
void _breakpointKeyParity
void _containerKeyParity

interface DtcgDimension {
  $value: { value: number; unit: string }
}

interface DtcgRef {
  $value: string
}

function resolveScale<K extends string>(
  systemGroup: Record<K, DtcgRef>,
  globalGroup: Record<string, DtcgDimension>
): {
  css: Readonly<Record<K, string>>
  px: Readonly<Record<K, number>>
  order: readonly K[]
} {
  const entries: Array<{ key: K; css: string; px: number }> = []

  for (const [key, token] of Object.entries(systemGroup) as Array<[K, DtcgRef]>) {
    const match = token.$value.match(/^\{pd\.global\.layout\.(?:breakpoint|container)\.([^}]+)\}$/)
    const step = match?.[1]
    const dim = step ? globalGroup[step]?.$value : undefined
    if (!dim) {
      throw new Error(`Invalid layout token reference for "${key}": "${token.$value}"`)
    }
    const css = `${dim.value}${dim.unit}`
    const px = dim.unit === 'rem' || dim.unit === 'em' ? dim.value * 16 : dim.value
    entries.push({ key, css, px })
  }

  entries.sort((a, b) => a.px - b.px)

  return {
    css: Object.freeze(Object.fromEntries(entries.map((e) => [e.key, e.css])) as Record<K, string>),
    px: Object.freeze(Object.fromEntries(entries.map((e) => [e.key, e.px])) as Record<K, number>),
    order: Object.freeze(entries.map((e) => e.key))
  }
}

const bp = resolveScale<BreakpointKey>(
  systemLayoutJson.pd.system.layout.breakpoint,
  globalLayoutJson.pd.global.layout.breakpoint
)

const ct = resolveScale<ContainerKey>(
  systemLayoutJson.pd.system.layout.container,
  globalLayoutJson.pd.global.layout.container
)

export const breakpoints: Readonly<Record<BreakpointKey, string>> = bp.css
export const breakpointPx: Readonly<Record<BreakpointKey, number>> = bp.px
export const breakpointOrder: readonly BreakpointKey[] = bp.order

export const containers: Readonly<Record<ContainerKey, string>> = ct.css
export const containerPx: Readonly<Record<ContainerKey, number>> = ct.px
export const containerOrder: readonly ContainerKey[] = ct.order

/**
 * Returns a mobile-first `@media` condition matching viewports at or above `key`.
 * Example: `minWidth('lg')` -> `'(min-width: 1024px)'`
 */
export function minWidth(key: BreakpointKey): string {
  const value = breakpoints[key]
  if (!value) {
    throw new RangeError(`Unknown Pact Design breakpoint: "${String(key)}"`)
  }
  return `(min-width: ${value})`
}

/**
 * Returns a `@media` condition matching viewports strictly below `key` (`px - 0.02px`).
 * Example: `maxWidth('lg')` -> `'(max-width: 1023.98px)'`
 */
export function maxWidth(key: BreakpointKey): string {
  const pxVal = breakpointPx[key]
  if (pxVal === undefined) {
    throw new RangeError(`Unknown Pact Design breakpoint: "${String(key)}"`)
  }
  const bound = Number((pxVal - 0.02).toFixed(2))
  return `(max-width: ${bound}px)`
}

/**
 * Returns a `@container` condition matching containers at or above `key`.
 * Example: `containerMinWidth('sm')` -> `'(min-width: 24rem)'`
 */
export function containerMinWidth(key: ContainerKey): string {
  const value = containers[key]
  if (!value) {
    throw new RangeError(`Unknown Pact Design container width: "${String(key)}"`)
  }
  return `(min-width: ${value})`
}

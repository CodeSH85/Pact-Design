import type { Dictionary, FormatFnArguments } from 'style-dictionary/types'
import { parseDimension, toPx } from '../../utils/token.js'
import { getTokenValue } from '../transforms/dtcg.ts'

const FILE_HEADER = `/**
 * Do not edit directly, this file was auto-generated.
 */
`

interface LayoutQueryScale {
  css: Record<string, string>
  px: Record<string, number>
  keys: string[]
}

function extractLayoutScale(dictionary: Dictionary, group: 'breakpoint' | 'container'): LayoutQueryScale {
  const entries: Array<{ key: string; css: string; px: number }> = []

  for (const token of dictionary.allTokens) {
    const path = token.path.filter((seg) => seg !== '$root')
    if (path[0] !== 'pd' || path[1] !== 'system' || path[2] !== 'layout' || path[3] !== group) {
      continue
    }
    const key = path.slice(4).join('-')
    const css = String(getTokenValue(token) ?? '').trim()
    const pxVal = toPx(parseDimension(css))
    if (!key || !css || pxVal === null) {
      throw new Error(`Invalid layout.${group} token "${token.path.join('.')}": "${css}"`)
    }
    entries.push({ key, css, px: pxVal })
  }

  entries.sort((a, b) => a.px - b.px)

  return {
    css: Object.fromEntries(entries.map((e) => [e.key, e.css])),
    px: Object.fromEntries(entries.map((e) => [e.key, e.px])),
    keys: entries.map((e) => e.key)
  }
}

export function formatBreakpointsJs({ dictionary }: FormatFnArguments): string {
  const bp = extractLayoutScale(dictionary, 'breakpoint')
  const ct = extractLayoutScale(dictionary, 'container')

  return `${FILE_HEADER}export const breakpoints = Object.freeze(${JSON.stringify(bp.css, null, 2)})

export const breakpointPx = Object.freeze(${JSON.stringify(bp.px, null, 2)})

export const breakpointOrder = Object.freeze(${JSON.stringify(bp.keys)})

export const containers = Object.freeze(${JSON.stringify(ct.css, null, 2)})

export const containerPx = Object.freeze(${JSON.stringify(ct.px, null, 2)})

export const containerOrder = Object.freeze(${JSON.stringify(ct.keys)})

/**
 * Returns a mobile-first \`@media\` condition matching viewports at or above \`key\`.
 * Example: \`minWidth('lg')\` -> \`'(min-width: 1024px)'\`
 */
export function minWidth(key) {
  const value = breakpoints[key]
  if (!value) {
    throw new RangeError(\`Unknown Pact Design breakpoint: "\${String(key)}"\`)
  }
  return \`(min-width: \${value})\`
}

/**
 * Returns a \`@media\` condition matching viewports strictly below \`key\` (\`px - 0.02px\`).
 * Example: \`maxWidth('lg')\` -> \`'(max-width: 1023.98px)'\`
 */
export function maxWidth(key) {
  const pxVal = breakpointPx[key]
  if (pxVal === undefined) {
    throw new RangeError(\`Unknown Pact Design breakpoint: "\${String(key)}"\`)
  }
  const bound = Number((pxVal - 0.02).toFixed(2))
  return \`(max-width: \${bound}px)\`
}

/**
 * Returns a \`@container\` condition matching containers at or above \`key\`.
 * Example: \`containerMinWidth('sm')\` -> \`'(min-width: 24rem)'\`
 */
export function containerMinWidth(key) {
  const value = containers[key]
  if (!value) {
    throw new RangeError(\`Unknown Pact Design container width: "\${String(key)}"\`)
  }
  return \`(min-width: \${value})\`
}
`
}

export function formatBreakpointsDts({ dictionary }: FormatFnArguments): string {
  const bp = extractLayoutScale(dictionary, 'breakpoint')
  const ct = extractLayoutScale(dictionary, 'container')

  const bpKeyUnion = bp.keys.map((k) => `'${k}'`).join(' | ')
  const ctKeyUnion = ct.keys.map((k) => `'${k}'`).join(' | ')

  return `${FILE_HEADER}export type BreakpointKey = ${bpKeyUnion}
export type ContainerKey = ${ctKeyUnion}

export declare const breakpoints: Readonly<Record<BreakpointKey, string>>
export declare const breakpointPx: Readonly<Record<BreakpointKey, number>>
export declare const breakpointOrder: readonly BreakpointKey[]

export declare const containers: Readonly<Record<ContainerKey, string>>
export declare const containerPx: Readonly<Record<ContainerKey, number>>
export declare const containerOrder: readonly ContainerKey[]

export declare function minWidth(key: BreakpointKey): string
export declare function maxWidth(key: BreakpointKey): string
export declare function containerMinWidth(key: ContainerKey): string
`
}

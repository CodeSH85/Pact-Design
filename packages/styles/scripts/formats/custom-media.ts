import type { Dictionary } from 'style-dictionary/types'
import { dimensionToPx, parseDimension } from '@pact-design/tokens/utils/token.js'
import { getTokenValue } from '../transforms/dtcg.ts'

/**
 * Generates internal `@custom-media` breakpoint rules from `pd.system.layout.breakpoint.*`.
 * These rules are resolved at build time by Lightning CSS (`drafts.customMedia: true`)
 * into standard `@media` queries so external consumers never need Lightning CSS.
 */
export function formatCustomMedia(dictionary: Dictionary): string {
  const entries: Array<{ key: string; css: string; px: number }> = []

  for (const token of dictionary.allTokens) {
    const path = token.path.filter((seg) => seg !== '$root')
    if (path[0] !== 'pd' || path[1] !== 'system' || path[2] !== 'layout' || path[3] !== 'breakpoint') {
      continue
    }
    const key = path.slice(4).join('-')
    const css = String(getTokenValue(token) ?? '').trim()
    const pxVal = dimensionToPx(parseDimension(css))
    if (!key || !css || pxVal === null) {
      throw new Error(`Invalid layout.breakpoint token "${token.path.join('.')}": "${css}"`)
    }
    entries.push({ key, css, px: pxVal })
  }

  entries.sort((a, b) => a.px - b.px)

  const lines: string[] = []
  for (const { key, css } of entries) {
    lines.push(`@custom-media --pd-breakpoint-${key} (min-width: ${css});`)
  }
  for (const { key, px } of entries) {
    const down = Number((px - 0.02).toFixed(2))
    lines.push(`@custom-media --pd-breakpoint-${key}-down (max-width: ${down}px);`)
  }

  return `${lines.join('\n')}\n`
}

import { toKebabCase } from '@pact-design/tokens/utils/helper.js'
import {
  normalizeTokenPath,
  resolveUnoRule,
  UNO_SLOTS,
  type TokenMetaEntry,
  type UnoRule,
  type UnoSlot
} from './rules.ts'

export type FontSizeValue = string | [string, Record<string, string>]

export type UnoTheme = {
  [K in UnoSlot]: K extends 'fontSize' ? Record<string, FontSizeValue> : Record<string, string>
}

const FILE_HEADER = `/**
 * Do not edit directly, this file was auto-generated.
 */
`

function createEmptyTheme(): UnoTheme {
  return Object.fromEntries(UNO_SLOTS.map((slot) => [slot, {}])) as UnoTheme
}

function resolveBaseKey(rawPath: string[], keyFrom: UnoRule['keyFrom'] = 'category'): string {
  const [, category, ...rest] = normalizeTokenPath(rawPath)
  switch (keyFrom) {
    case 'self':
      return category
    case 'category':
      return rest.join('-')
    case 'category-sub':
      return rest.slice(1).join('-')
    case 'sub-kebab':
      return rest.map(toKebabCase).join('-')
    case 'tier':
      return `${category}-${rest.join('-')}`
  }
}

function resolveKeys(rawPath: string[], rule: UnoRule): string[] {
  const baseKey = resolveBaseKey(rawPath, rule.keyFrom)
  const primary = `${rule.prefix ?? ''}${baseKey}`
  const keys: string[] = primary ? [primary] : []

  if (rule.defaultFor && baseKey === rule.defaultFor) {
    keys.push('DEFAULT')
  }
  if (rule.extraKeys) {
    keys.push(...rule.extraKeys)
  }

  return keys
}

export function extractUnoTheme(tokens: TokenMetaEntry[]): UnoTheme {
  const theme = createEmptyTheme()
  const unclassified: string[] = []

  for (const token of tokens) {
    const resolved = resolveUnoRule(token)
    if (resolved === undefined) {
      unclassified.push(token.path.join('.'))
      continue
    }
    if (resolved === false) continue

    const rules = Array.isArray(resolved) ? resolved : [resolved]

    for (const rule of rules) {
      const keys = resolveKeys(token.path, rule)
      let value: FontSizeValue
      if (rule.rawValue) {
        if (!token.value) {
          throw new Error(
            `Token "${token.path.join('.')}" requires a resolved literal value from @pact-design/tokens`
          )
        }
        value = token.value
      } else if (rule.typographyTuple) {
        value = [
          `var(--${token.name}-font-size)`,
          {
            'line-height': `var(--${token.name}-line-height)`,
            'letter-spacing': `var(--${token.name}-letter-spacing)`,
            'font-weight': `var(--${token.name}-font-weight)`,
            'font-family': `var(--${token.name}-font-family)`
          }
        ]
      } else {
        value = `var(--${token.name})`
      }

      for (const slot of rule.slots) {
        const bucket = theme[slot] as Record<string, FontSizeValue>
        for (const key of keys) {
          bucket[key] = value
        }
      }
    }
  }

  if (unclassified.length > 0) {
    throw new Error(
      `Unclassified tokens missing a rule in packages/styles/src/uno/rules.ts:\n  - ${unclassified.join('\n  - ')}`
    )
  }

  return theme
}

export function formatUnoTheme(tokens: TokenMetaEntry[]): string {
  const dynamicTheme = extractUnoTheme(tokens)

  return `${FILE_HEADER}export const pactTheme = ${JSON.stringify(dynamicTheme, null, 2)}
`
}

export function formatUnoPreset(themeCss: string, tokensCss: string): string {
  return `${FILE_HEADER}import { pactTheme } from './theme.js'

export { pactTheme }

export const pactThemeCss = ${JSON.stringify(themeCss.trim())}
export const pactTokensCss = ${JSON.stringify(tokensCss.trim())}

export function pactPreset(options = {}) {
  const preset = {
    name: 'pact-design',
    theme: pactTheme
  }

  const mode = options.preflights
  if (mode === true || mode === 'theme') {
    preset.preflights = [
      { getCSS: () => pactThemeCss }
    ]
  } else if (mode === 'tokens') {
    preset.preflights = [
      { getCSS: () => pactTokensCss }
    ]
  } else if (mode === 'all') {
    preset.preflights = [
      { getCSS: () => pactTokensCss },
      { getCSS: () => pactThemeCss }
    ]
  }

  return preset
}

export default pactPreset
`
}

export function formatUnoThemeTypes(): string {
  const themeFields = UNO_SLOTS.map((slot) =>
    `  ${slot}: Record<string, ${slot === 'fontSize' ? 'PactFontSizeValue' : 'string'}>`
  ).join('\n')

  return `${FILE_HEADER}export type PactFontSizeValue = string | [string, Record<string, string>]

export interface PactTheme {
${themeFields}
}

export declare const pactTheme: PactTheme
`
}

export function formatUnoTypes(): string {
  return `${FILE_HEADER}import type { PactFontSizeValue, PactTheme } from './theme.js'

export type { PactFontSizeValue, PactTheme }
export { pactTheme } from './theme.js'

export type PactPreflightsOption = boolean | 'theme' | 'tokens' | 'all'

export interface PactPresetOptions {
  preflights?: PactPreflightsOption
}

export interface PactPreflight {
  getCSS: () => string
}

export interface PactPreset {
  name: string
  theme: PactTheme
  preflights?: PactPreflight[]
}

export declare const pactThemeCss: string
export declare const pactTokensCss: string
export declare function pactPreset(options?: PactPresetOptions): PactPreset
export default pactPreset
`
}

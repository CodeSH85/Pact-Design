import {
  colorValueToCss,
  colorValueToHex,
  colorValueToOklch
} from '@pact-design/tokens/utils/color.js'
import {
  calculateAPCA,
  calculateContrast,
  getApcaLevel,
  pickReadableTextColor
} from '@pact-design/tokens/utils/contrast.js'
import {
  dimensionToCss,
  dimensionToPx,
  flattenTokenFiles,
  formatTokenValue,
  getCategoryFromPath,
  parseTokenRef,
  resolveTokenValue,
  toCssVarName
} from '@pact-design/tokens/utils/token.js'
import type { Token, TokenFiles, TokenGroupJson } from '../types/tokens'

export interface TokenCatalog {
  files: TokenFiles
  lightTokens: Map<string, Token>
  darkTokens: Map<string, Token>
  lightCompactTokens: Map<string, Token>
  darkCompactTokens: Map<string, Token>
}

const TOKEN_MODULES = import.meta.glob<TokenGroupJson>(
  '../../../packages/tokens/src/**/*.json',
  { eager: true, import: 'default' }
)

const STEM_TO_CATEGORY: Record<string, string> = {
  radius: 'border'
}

function mergeTokenGroup(target: TokenGroupJson, source: TokenGroupJson): TokenGroupJson {
  for (const [key, val] of Object.entries(source)) {
    const existing = target[key]
    if (
      existing &&
      typeof existing === 'object' &&
      !Array.isArray(existing) &&
      !('$value' in existing) &&
      val &&
      typeof val === 'object' &&
      !Array.isArray(val) &&
      !('$value' in val)
    ) {
      mergeTokenGroup(existing as TokenGroupJson, val as TokenGroupJson)
    } else {
      target[key] = val
    }
  }
  return target
}

let cachedData: TokenCatalog | null = null

export function loadTokenCatalog(): TokenCatalog {
  if (cachedData) return cachedData

  const files: TokenFiles = {}

  for (const [rawPath, json] of Object.entries(TOKEN_MODULES)) {
    const rel = rawPath.replace(/^.*\/packages\/tokens\/src\//, '')
    const parts = rel.split('/')
    if (parts.length !== 2) continue

    const [tier, fileName] = parts
    const modeMatch = fileName.match(/^(.+?)(\.(?:light|dark|comfortable|compact))?\.json$/)
    if (!modeMatch) continue

    const stem = modeMatch[1]
    const modeSuffix = modeMatch[2] ?? ''
    const groupedStem = tier === 'component' ? stem : (STEM_TO_CATEGORY[stem] ?? stem)
    const key = `tokens/${tier}/${groupedStem}${modeSuffix}.json`

    const cloned = structuredClone(json)
    files[key] = files[key] ? mergeTokenGroup(files[key], cloned) : cloned
  }

  const light = flattenTokenFiles(files, 'light', 'comfortable')
  const dark = flattenTokenFiles(files, 'dark', 'comfortable')
  const lightCompact = flattenTokenFiles(files, 'light', 'compact')
  const darkCompact = flattenTokenFiles(files, 'dark', 'compact')

  cachedData = {
    files,
    lightTokens: light.tokens,
    darkTokens: dark.tokens,
    lightCompactTokens: lightCompact.tokens,
    darkCompactTokens: darkCompact.tokens
  }
  return cachedData
}

export {
  calculateAPCA,
  calculateContrast,
  colorValueToCss,
  colorValueToHex,
  colorValueToOklch,
  dimensionToCss,
  dimensionToPx,
  formatTokenValue,
  getApcaLevel,
  getCategoryFromPath,
  parseTokenRef,
  pickReadableTextColor,
  resolveTokenValue,
  toCssVarName
}

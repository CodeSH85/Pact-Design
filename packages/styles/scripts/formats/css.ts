import type { Dictionary, TransformedToken } from 'style-dictionary/types'
import { createPropertyFormatter } from 'style-dictionary/utils'
import { dimensionToCss, parseTokenRef, TYPOGRAPHY_PROPS, type CompositePropMeta } from '@pact-design/tokens/utils/token.js'
import { getTokenType, getTokenValue } from '../transforms/dtcg.ts'

const COMPOSITE_SUBPROPS: Record<string, Record<string, CompositePropMeta>> = {
  typography: TYPOGRAPHY_PROPS
}

const SHADOW_SHORTHAND_KEYS = ['offsetX', 'offsetY', 'blur', 'spread', 'color'] as const

/**
 * Fix JS integer-key hoisting (e.g. "10" appearing before "01") when sibling
 * tokens share the same parent path and end with numeric scale keys.
 */
function sortNumericScales(tokens: TransformedToken[]): TransformedToken[] {
  return [...tokens].sort((a, b) => {
    if (a.path.length === b.path.length && a.path.length > 1) {
      const sameParent = a.path.slice(0, -1).every((seg, i) => seg === b.path[i])
      if (sameParent) {
        const aKey = a.path[a.path.length - 1]
        const bKey = b.path[b.path.length - 1]
        if (/^\d+$/.test(aKey) && /^\d+$/.test(bKey)) {
          return Number(aKey) - Number(bKey)
        }
      }
    }
    return 0
  })
}

function lookupRefToken(rawVal: unknown, dictionary: Dictionary): TransformedToken | null {
  const ref = parseTokenRef(rawVal)
  if (!ref) return null
  const found = ref.split('.').reduce<unknown>((acc, part) => {
    if (acc && typeof acc === 'object' && part in acc) {
      return (acc as Record<string, unknown>)[part]
    }
    return undefined
  }, dictionary.tokens)
  return (found as TransformedToken | undefined) ?? null
}

/**
 * Breakpoints are compile-time `@custom-media` constants, not runtime CSS custom properties.
 */
function isCompileTimeBreakpoint(token: TransformedToken): boolean {
  const path = token.path.filter((seg) => seg !== '$root')
  return path[0] === 'pd' && path[1] === 'system' && path[2] === 'layout' && path[3] === 'breakpoint'
}

function getAlphaExtension(token: TransformedToken): unknown {
  const ext = (token.original?.$extensions ?? token.$extensions) as Record<string, unknown> | undefined
  return ext?.['org.pact.alpha']
}

function formatAlphaPercentExpr(
  rawAlpha: unknown,
  dictionary: Dictionary,
  outputReferences: boolean
): string {
  const target = lookupRefToken(rawAlpha, dictionary)
  if (outputReferences && target) {
    return `calc(var(--${target.name}) * 100%)`
  }
  const numeric = Number(target ? getTokenValue(target) : rawAlpha)
  if (Number.isNaN(numeric)) {
    throw new Error(`Invalid org.pact.alpha value "${String(rawAlpha)}"`)
  }
  return `${Math.round(numeric * 100)}%`
}

export function formatTokenLines(
  tokens: TransformedToken[],
  dictionary: Dictionary,
  { outputReferences = true, usesDtcg = true }: { outputReferences?: boolean; usesDtcg?: boolean } = {}
): string[] {
  const formatProperty = createPropertyFormatter({
    outputReferences,
    dictionary,
    format: 'css',
    usesDtcg
  })

  const sortedTokens = sortNumericScales(tokens.filter((t) => !isCompileTimeBreakpoint(t)))
  const lines: string[] = []

  for (const token of sortedTokens) {
    const type = getTokenType(token)
    const origVal = usesDtcg ? token.original?.$value : token.original?.value

    // Synthesize dynamic `color-mix(in oklch, ...)` for tokens carrying `org.pact.alpha`
    const alphaExt = getAlphaExtension(token)
    if (type === 'color' && alphaExt !== undefined) {
      const pctExpr = formatAlphaPercentExpr(alphaExt, dictionary, outputReferences)
      const aliasTarget = lookupRefToken(origVal, dictionary)
      const colorExpr = outputReferences && aliasTarget
        ? `var(--${aliasTarget.name})`
        : String(getTokenValue(token))
      lines.push(`  --${token.name}: color-mix(in oklch, ${colorExpr} ${pctExpr}, transparent);`)
      continue
    }

    const propsMap = type ? COMPOSITE_SUBPROPS[type] : undefined
    if (propsMap) {
      const aliasTarget = lookupRefToken(origVal, dictionary)

      for (const [prop, meta] of Object.entries(propsMap)) {
        const subName = `${token.name}-${meta.css}`
        if (aliasTarget) {
          const targetVal = getTokenValue(aliasTarget) as Record<string, unknown> | undefined
          const refSubVal = outputReferences
            ? `var(--${aliasTarget.name}-${meta.css})`
            : dimensionToCss(targetVal?.[prop])
          lines.push(`  --${subName}: ${refSubVal};`)
          continue
        }

        const rawSub = (origVal as Record<string, unknown> | undefined)?.[prop]
        if (rawSub === undefined) continue

        const refTarget = lookupRefToken(rawSub, dictionary)
        if (outputReferences && refTarget) {
          lines.push(`  --${subName}: var(--${refTarget.name});`)
          continue
        }
        const resolvedSub = refTarget ? getTokenValue(refTarget) : dimensionToCss(rawSub)

        lines.push(
          formatProperty({
            ...token,
            name: subName,
            path: [...token.path, meta.css],
            key: `{${[...token.path, meta.css].join('.')}}`,
            $type: meta.type,
            type: meta.type,
            $value: resolvedSub,
            value: resolvedSub,
            original: {
              ...token.original,
              $type: meta.type,
              type: meta.type,
              $value: rawSub,
              value: rawSub
            }
          })
        )
      }

      if (outputReferences) {
        const shorthand =
          `var(--${token.name}-font-weight) var(--${token.name}-font-size)/var(--${token.name}-line-height) var(--${token.name}-font-family)`
        lines.push(`  --${token.name}: ${shorthand};`)
      } else {
        lines.push(`  --${token.name}: ${getTokenValue(token)};`)
      }
      continue
    }

    if (type === 'shadow') {
      const aliasTarget = outputReferences ? lookupRefToken(origVal, dictionary) : null
      if (aliasTarget) {
        lines.push(`  --${token.name}: var(--${aliasTarget.name});`)
        continue
      }
      if (outputReferences && origVal && typeof origVal === 'object') {
        const parts = SHADOW_SHORTHAND_KEYS
          .map((key) => {
            const rawSub = (origVal as Record<string, unknown>)[key]
            if (rawSub === undefined) return null
            const refTarget = lookupRefToken(rawSub, dictionary)
            return refTarget ? `var(--${refTarget.name})` : dimensionToCss(rawSub)
          })
          .filter(Boolean)
        lines.push(`  --${token.name}: ${parts.join(' ')};`)
        continue
      }
      lines.push(`  --${token.name}: ${getTokenValue(token)};`)
      continue
    }

    const aliasTarget = outputReferences ? lookupRefToken(origVal, dictionary) : null
    if (aliasTarget) {
      lines.push(`  --${token.name}: var(--${aliasTarget.name});`)
      continue
    }

    lines.push(formatProperty(token))
  }

  return lines.filter(Boolean)
}

export interface TokenCssBundle {
  globalCss: string
  systemCss: string
  lightThemeCss: string
  darkThemeCss: string
  componentCss: string
  indexCss: string
}

function isThemedSourceFile(token: TransformedToken): boolean {
  const filePath = token.filePath ?? ''
  return filePath.endsWith('.light.json') || filePath.endsWith('.dark.json')
}

export function buildTokenCssBundle(
  lightDictionary: Dictionary,
  darkDictionary: Dictionary
): TokenCssBundle {
  const globalTokens = lightDictionary.allTokens.filter((t) => t.path[1] === 'global')
  const systemBaseTokens = lightDictionary.allTokens.filter(
    (t) => t.path[1] === 'system' && !isThemedSourceFile(t)
  )
  const componentBaseTokens = lightDictionary.allTokens.filter(
    (t) => t.path[1] === 'component' && !isThemedSourceFile(t)
  )
  const lightThemeTokens = lightDictionary.allTokens.filter(
    (t) => (t.path[1] === 'system' || t.path[1] === 'component') && isThemedSourceFile(t)
  )
  const darkThemeTokens = darkDictionary.allTokens.filter(
    (t) => (t.path[1] === 'system' || t.path[1] === 'component') && isThemedSourceFile(t)
  )

  const globalLines = formatTokenLines(globalTokens, lightDictionary)
  const systemLines = formatTokenLines(systemBaseTokens, lightDictionary)
  const lightThemeLines = formatTokenLines(lightThemeTokens, lightDictionary)
  const lightThemeLineSet = new Set(lightThemeLines.map((l) => l.trim()))
  const darkThemeLines = formatTokenLines(darkThemeTokens, darkDictionary).filter(
    (l) => !lightThemeLineSet.has(l.trim())
  )
  const componentLines = formatTokenLines(componentBaseTokens, lightDictionary)

  const globalCss = `:root {\n${globalLines.join('\n')}\n}\n`
  const systemCss = `:root {\n${systemLines.join('\n')}\n}\n`
  const lightThemeCss = `:root, [data-theme="light"] {\n${lightThemeLines.join('\n')}\n}\n`
  const indentedDarkLines = darkThemeLines.map((l) => `  ${l}`).join('\n')
  const darkThemeCss =
    `[data-theme="dark"] {\n${darkThemeLines.join('\n')}\n}\n\n` +
    `@media (prefers-color-scheme: dark) {\n  [data-theme="system"] {\n${indentedDarkLines}\n  }\n}\n`
  const componentCss = `:root {\n${componentLines.join('\n')}\n}\n`

  const indexCss = [
    globalCss,
    systemCss,
    lightThemeCss,
    darkThemeCss,
    componentCss
  ].join('\n')

  return {
    globalCss,
    systemCss,
    lightThemeCss,
    darkThemeCss,
    componentCss,
    indexCss
  }
}

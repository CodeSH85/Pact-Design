import type { Dictionary, FormatFnArguments, TransformedToken } from 'style-dictionary/types'
import { createPropertyFormatter, fileHeader } from 'style-dictionary/utils'
import { dimensionToCss, refOf, TYPOGRAPHY_PROPS } from '../../utils/token.js'
import { getTokenType, getTokenValue } from '../transforms/dtcg.ts'

interface CompositePropMeta {
  type: string
  css: string
  hint: string
}

/**
 * StyleDictionary's DTCG Types Map Util has some issue with some token types, we need to implement ourself
 * @link https://github.com/style-dictionary/style-dictionary/issues/1600
 */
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
  const ref = refOf(rawVal)
  if (!ref) return null
  const found = ref.split('.').reduce<unknown>((acc, part) => {
    if (acc && typeof acc === 'object' && part in acc) {
      return (acc as Record<string, unknown>)[part]
    }
    return undefined
  }, dictionary.tokens)
  return (found as TransformedToken | undefined) ?? null
}

export interface ExpandOptions {
  outputReferences?: boolean
  usesDtcg?: boolean
}

export function expandAndFormatTokens(
  dictionary: Dictionary,
  { outputReferences = true, usesDtcg = true }: ExpandOptions = {}
): string {
  const formatProperty = createPropertyFormatter({
    outputReferences,
    dictionary,
    format: 'css',
    usesDtcg
  })

  const sortedTokens = sortNumericScales(dictionary.allTokens)
  const lines: string[] = []

  for (const token of sortedTokens) {
    const type = getTokenType(token)
    const propsMap = type ? COMPOSITE_SUBPROPS[type] : undefined

    if (propsMap) {
      const origVal = usesDtcg ? token.original?.$value : token.original?.value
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
      const origVal = usesDtcg ? token.original?.$value : token.original?.value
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

    const origVal = usesDtcg ? token.original?.$value : token.original?.value
    const aliasTarget = outputReferences ? lookupRefToken(origVal, dictionary) : null
    if (aliasTarget) {
      lines.push(`  --${token.name}: var(--${aliasTarget.name});`)
      continue
    }

    lines.push(formatProperty(token))
  }

  return lines.filter(Boolean).join('\n')
}

export async function formatThemedCss({ dictionary, file, options }: FormatFnArguments): Promise<string> {
  const header = await fileHeader({ file })
  const usesDtcg = options.usesDtcg ?? true
  const outputReferences = typeof options.outputReferences === 'boolean' ? options.outputReferences : true
  const lightVars = expandAndFormatTokens(dictionary, { outputReferences, usesDtcg })

  const darkDictionary = options.darkDictionary as Dictionary | undefined
  const themedPaths = options.themedPaths as ReadonlySet<string> | undefined
  if (!darkDictionary) {
    throw new Error('css/variables-themed format requires `options.darkDictionary`')
  }
  if (!themedPaths) {
    throw new Error('css/variables-themed format requires `options.themedPaths`')
  }

  const darkOnlyDict: Dictionary = {
    ...darkDictionary,
    allTokens: darkDictionary.allTokens.filter((t) => themedPaths.has(t.path.join('.')))
  }
  const lightLineSet = new Set(lightVars.split('\n').map((line) => line.trim()))
  const darkVars = expandAndFormatTokens(darkOnlyDict, { outputReferences, usesDtcg })
    .split('\n')
    .filter((line) => !lightLineSet.has(line.trim()))
    .join('\n')
  const indentedDarkVars = darkVars
    .split('\n')
    .map((line) => (line.length > 0 ? `  ${line}` : line))
    .join('\n')

  return (
    `${header}:root, [data-theme="light"] {\n${lightVars}\n}\n\n` +
    `[data-theme="dark"] {\n${darkVars}\n}\n\n` +
    `@media (prefers-color-scheme: dark) {\n  [data-theme="system"] {\n${indentedDarkVars}\n  }\n}\n`
  )
}

import type { FormatFnArguments } from 'style-dictionary/types'
import { getTokenType, getTokenValue } from '../transforms/dtcg.ts'

export interface TokenMetaEntry {
  name: string
  path: string[]
  $type?: string
  value?: string
}

export function formatTokenMeta({ dictionary }: FormatFnArguments): string {
  const entries: TokenMetaEntry[] = dictionary.allTokens.map((token) => {
    const $type = getTokenType(token)
    const rawValue = getTokenValue(token)
    const value = typeof rawValue === 'string' || typeof rawValue === 'number'
      ? String(rawValue)
      : undefined
    const path = token.path.filter((seg) => seg !== '$root')
    const entry: TokenMetaEntry = { name: token.name, path }
    if ($type) entry.$type = $type
    if (value !== undefined) entry.value = value
    return entry
  })
  return `${JSON.stringify(entries, null, 2)}\n`
}

import { searchIndex, type SearchDocumentEntry } from 'virtual:pact-search-index'

export interface SearchHit {
  entry: SearchDocumentEntry
  score: number
  snippet: string
}

export interface SearchResultGroup {
  name: string
  hits: SearchHit[]
}

export interface HighlightSegment {
  text: string
  match: boolean
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function tokenizeQuery(rawQuery: string): string[] {
  return rawQuery
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
}

function scoreEntry(
  entry: SearchDocumentEntry,
  fullQuery: string,
  tokens: string[]
): number {
  const titleLower = entry.title.toLowerCase()
  const pageTitleLower = entry.pageTitle.toLowerCase()
  const pageIdLower = entry.pageId.toLowerCase()
  const descLower = entry.description.toLowerCase()
  const contentLower = entry.content.toLowerCase()

  let score = 0

  for (const token of tokens) {
    let tokenScore = 0
    if (titleLower.includes(token)) {
      tokenScore += titleLower.startsWith(token) ? 90 : 60
    }
    if (pageIdLower.includes(token)) {
      tokenScore += pageIdLower === token ? 100 : 50
    }
    if (descLower.includes(token)) {
      tokenScore += 28
    }
    if (contentLower.includes(token)) {
      tokenScore += 15
    }
    if (tokenScore === 0) {
      return 0
    }
    score += tokenScore
  }

  if (entry.kind === 'page') {
    score += 35
    if (pageIdLower === fullQuery || pageTitleLower === fullQuery) {
      score += 600
    } else if (pageTitleLower.startsWith(fullQuery) || pageIdLower.startsWith(fullQuery)) {
      score += 260
    } else if (pageTitleLower.includes(fullQuery)) {
      score += 140
    }
  } else if (titleLower.includes(fullQuery)) {
    score += 120
  }

  return score
}

function buildSnippet(entry: SearchDocumentEntry, tokens: string[]): string {
  const desc = entry.description.trim()
  const content = entry.content.trim()

  if (desc) {
    const descLower = desc.toLowerCase()
    const descHasToken = tokens.some((token) => descLower.includes(token))
    if (descHasToken) {
      return desc.length > 130 ? `${desc.slice(0, 130)}…` : desc
    }
  }

  if (content) {
    const contentLower = content.toLowerCase()
    let earliest = -1
    for (const token of tokens) {
      const idx = contentLower.indexOf(token)
      if (idx !== -1 && (earliest === -1 || idx < earliest)) {
        earliest = idx
      }
    }

    if (earliest !== -1) {
      const start = Math.max(0, earliest - 28)
      const end = Math.min(content.length, earliest + 96)
      const prefix = start > 0 ? '…' : ''
      const suffix = end < content.length ? '…' : ''
      return `${prefix}${content.slice(start, end).trim()}${suffix}`
    }
  }

  if (desc) {
    return desc.length > 130 ? `${desc.slice(0, 130)}…` : desc
  }
  return content.length > 130 ? `${content.slice(0, 130)}…` : content
}

export function searchDocs(rawQuery: string, limit = 24): SearchResultGroup[] {
  const fullQuery = rawQuery.trim().toLowerCase()
  const tokens = tokenizeQuery(rawQuery)
  if (tokens.length === 0) return []

  const hits: SearchHit[] = []
  for (const entry of searchIndex) {
    const score = scoreEntry(entry, fullQuery, tokens)
    if (score > 0) {
      hits.push({
        entry,
        score,
        snippet: buildSnippet(entry, tokens)
      })
    }
  }

  hits.sort((a, b) => b.score - a.score || a.entry.title.localeCompare(b.entry.title))
  const topHits = hits.slice(0, limit)

  const groupMap = new Map<string, { maxScore: number; hits: SearchHit[] }>()
  for (const hit of topHits) {
    const existing = groupMap.get(hit.entry.group)
    if (existing) {
      existing.hits.push(hit)
      if (hit.score > existing.maxScore) {
        existing.maxScore = hit.score
      }
    } else {
      groupMap.set(hit.entry.group, { maxScore: hit.score, hits: [hit] })
    }
  }

  return [...groupMap.entries()]
    .sort(([, a], [, b]) => b.maxScore - a.maxScore)
    .map(([name, bucket]) => ({
      name,
      hits: bucket.hits
    }))
}

export function getSearchEntryById(id: string): SearchDocumentEntry | undefined {
  return searchIndex.find((entry) => entry.id === id)
}

export function splitHighlightSegments(text: string, tokens: string[]): HighlightSegment[] {
  if (!text || tokens.length === 0) {
    return [{ text, match: false }]
  }

  const unique = [...new Set(tokens)].sort((a, b) => b.length - a.length)
  const pattern = new RegExp(`(${unique.map(escapeRegExp).join('|')})`, 'gi')
  const parts = text.split(pattern)

  return parts
    .filter((part) => part.length > 0)
    .map((part) => {
      const lower = part.toLowerCase()
      return {
        text: part,
        match: unique.some((token) => lower === token)
      }
    })
}

import fs from 'node:fs'
import path from 'node:path'
import type { Plugin } from 'vite'

export interface SearchDocumentEntry {
  id: string
  kind: 'page' | 'section'
  group: string
  pageId: string
  pageTitle: string
  title: string
  route: string
  hash?: string
  description: string
  content: string
}

const VIRTUAL_MODULE_ID = 'virtual:pact-search-index'
const RESOLVED_VIRTUAL_ID = `\0${VIRTUAL_MODULE_ID}`

function slugify(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^\p{L}\p{N}\-_]/gu, '')
}

function parseFrontmatter(raw: string): {
  frontmatter: Record<string, string>
  body: string
} {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/)
  if (!match) {
    return { frontmatter: {}, body: raw }
  }

  const frontmatter: Record<string, string> = {}
  for (const line of match[1].split(/\r?\n/)) {
    const idx = line.indexOf(':')
    if (idx === -1) continue
    const key = line.slice(0, idx).trim()
    let val = line.slice(idx + 1).trim()
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1)
    }
    frontmatter[key] = val
  }

  return {
    frontmatter,
    body: raw.slice(match[0].length)
  }
}

function stripMdxToPlainText(markdown: string): string {
  return markdown
    // Remove fenced code blocks
    .replace(/```[\s\S]*?```/g, ' ')
    // Remove ComponentPreview JSX blocks
    .replace(/<ComponentPreview[\s\S]*?<\/ComponentPreview>/g, ' ')
    // Remove self-closing JSX/HTML tags
    .replace(/<[A-Za-z][^>]*\/>/g, ' ')
    // Remove opening/closing JSX/HTML tags
    .replace(/<\/?[A-Za-z][^>]*>/g, ' ')
    // Remove markdown horizontal rules & table alignment rows
    .replace(/^\s*[-*_]{3,}\s*$/gm, ' ')
    .replace(/^\s*\|?(?:\s*:?-+:?\s*\|)+\s*$/gm, ' ')
    // Convert markdown links [label](url) -> label
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    // Strip markdown heading / blockquote / list / emphasis / backtick markers
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^>\s?/gm, '')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/\|/g, ' ')
    .replace(/[*_`~]/g, '')
    // Collapse whitespace
    .replace(/\s+/g, ' ')
    .trim()
}

function resolveDocMeta(category: 'spec' | 'components', fileId: string, eyebrow?: string): {
  route: string
  group: string
} {
  if (category === 'components') {
    return {
      route: `/components/${fileId}`,
      group: eyebrow || '元件'
    }
  }
  if (fileId === 'introduction') {
    return { route: '/introduction', group: eyebrow || '開始' }
  }
  if (fileId === 'principles') {
    return { route: '/principles', group: eyebrow || '開始' }
  }
  return {
    route: `/foundations/${fileId}`,
    group: eyebrow || '設計基礎'
  }
}

function indexMdxFile(filePath: string, category: 'spec' | 'components'): SearchDocumentEntry[] {
  const raw = fs.readFileSync(filePath, 'utf-8')
  const fileId = path.basename(filePath, '.mdx')
  const { frontmatter, body } = parseFrontmatter(raw)

  const pageTitle = frontmatter.title || fileId
  const description = frontmatter.description || ''
  const { route, group } = resolveDocMeta(category, fileId, frontmatter.eyebrow)

  // Split body by level-2 headings (## ...) while ignoring headings inside fenced code blocks
  const lines = body.split(/\r?\n/)
  let inFence = false
  const introLines: string[] = []
  const sections: Array<{ heading: string; lines: string[] }> = []
  let currentSection: { heading: string; lines: string[] } | null = null

  for (const line of lines) {
    if (/^\s*```/.test(line)) {
      inFence = !inFence
    }
    if (!inFence) {
      const h2Match = line.match(/^##\s+(.+?)\s*$/)
      if (h2Match) {
        currentSection = { heading: h2Match[1].replace(/[*_`]/g, '').trim(), lines: [] }
        sections.push(currentSection)
        continue
      }
    }
    if (currentSection) {
      currentSection.lines.push(line)
    } else {
      introLines.push(line)
    }
  }

  const introPlain = stripMdxToPlainText(introLines.join('\n'))
  const entries: SearchDocumentEntry[] = [
    {
      id: `page:${category}:${fileId}`,
      kind: 'page',
      group,
      pageId: fileId,
      pageTitle,
      title: pageTitle,
      route,
      description: description || introPlain.slice(0, 140),
      content: [description, introPlain].filter(Boolean).join(' ')
    }
  ]

  const seenHashes = new Map<string, number>()

  for (let i = 0; i < sections.length; i++) {
    const sec = sections[i]
    const baseHash = slugify(sec.heading) || `section-${i + 1}`
    const count = seenHashes.get(baseHash) ?? 0
    seenHashes.set(baseHash, count + 1)
    const hash = count === 0 ? baseHash : `${baseHash}-${count + 1}`
    const plain = stripMdxToPlainText(sec.lines.join('\n'))

    entries.push({
      id: `section:${category}:${fileId}:${hash}`,
      kind: 'section',
      group,
      pageId: fileId,
      pageTitle,
      title: `${pageTitle} - ${sec.heading}`,
      route,
      hash,
      description: plain.slice(0, 160),
      content: plain
    })
  }

  return entries
}

function buildSearchIndex(contentDir: string): SearchDocumentEntry[] {
  const entries: SearchDocumentEntry[] = []

  const categories: Array<'spec' | 'components'> = ['spec', 'components']
  for (const category of categories) {
    const dir = path.join(contentDir, category)
    if (!fs.existsSync(dir)) continue
    const files = fs
      .readdirSync(dir)
      .filter((f) => f.endsWith('.mdx'))
      .sort((a, b) => a.localeCompare(b))

    for (const file of files) {
      entries.push(...indexMdxFile(path.join(dir, file), category))
    }
  }

  // Add built-in interactive playground routes
  entries.push(
    {
      id: 'page:app:components-playground',
      kind: 'page',
      group: '元件',
      pageId: 'components-playground',
      pageTitle: '元件 Playground',
      title: '元件 Playground',
      route: '/components/playground',
      description: '在單一畫面中集中檢視並實際操作 Pact Design 的所有互動元件與狀態表現。',
      content: 'Component Playground 互動元件 總覽 預覽 狀態'
    },
    {
      id: 'page:app:token-previewer',
      kind: 'page',
      group: '設計基礎',
      pageId: 'token-previewer',
      pageTitle: 'Token Previewer',
      title: 'Token Previewer',
      route: '/tokens',
      description: '依 Global、System 與 Component 三層檢視所有 Design Token 的範例預覽、來源參照與輸出值。',
      content: 'Token Previewer Design Token CSS Variables Global System Component 淺色 深色 主題 總覽 表格'
    }
  )

  return entries
}

export function pactSearchIndex(contentDir: string): Plugin {
  const resolvedContentDir = path.resolve(contentDir)

  return {
    name: 'pact-search-index',
    resolveId(id) {
      if (id === VIRTUAL_MODULE_ID) return RESOLVED_VIRTUAL_ID
      return null
    },
    load(id) {
      if (id !== RESOLVED_VIRTUAL_ID) return null
      const index = buildSearchIndex(resolvedContentDir)
      return `export const searchIndex = ${JSON.stringify(index)};\nexport default searchIndex;`
    },
    configureServer(server) {
      server.watcher.add(resolvedContentDir)

      const invalidate = (filePath: string) => {
        if (!filePath.endsWith('.mdx')) return
        const resolved = path.resolve(filePath)
        if (!resolved.startsWith(`${resolvedContentDir}${path.sep}`)) return
        const mod = server.moduleGraph.getModuleById(RESOLVED_VIRTUAL_ID)
        if (mod) {
          server.moduleGraph.invalidateModule(mod)
          server.ws.send({ type: 'full-reload' })
        }
      }

      server.watcher.on('change', invalidate)
      server.watcher.on('add', invalidate)
      server.watcher.on('unlink', invalidate)
    }
  }
}

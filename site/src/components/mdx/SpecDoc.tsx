import { useEffect, useState, type ComponentType } from 'react'
import { MDXProvider, type useMDXComponents } from '@mdx-js/react'
import { mdxComponents } from './MdxComponents'
import { DocFooter } from '../layout/DocFooter'
import {
  MobileTableOfContents,
  TableOfContents,
  useDocHeadings
} from '../layout/TableOfContents'

export type DocCategory = 'spec' | 'components'

interface SpecFrontmatter {
  title?: string
  eyebrow?: string
  description?: string
}

interface MdxSpecModule {
  default: ComponentType<{ components?: ReturnType<typeof useMDXComponents> }>
  frontmatter?: SpecFrontmatter
}

interface SpecRegistryEntry {
  id: string
  Content: MdxSpecModule['default']
  frontmatter: SpecFrontmatter
}

export interface SpecDocProps {
  id: string
  category?: DocCategory
  showHeader?: boolean
}

type MdxLoader = () => Promise<MdxSpecModule>

const specLoaders = import.meta.glob<MdxSpecModule>('../../../content/spec/*.mdx')
const componentLoaders = import.meta.glob<MdxSpecModule>('../../../content/components/*.mdx')

function buildLoaderRegistry(modules: Record<string, MdxLoader>): Record<string, MdxLoader> {
  const registry: Record<string, MdxLoader> = {}
  for (const [filePath, loader] of Object.entries(modules)) {
    const fileName = filePath.split('/').pop()
    if (!fileName) continue
    const id = fileName.replace(/\.mdx$/, '')
    registry[id] = loader
  }
  return registry
}

const loaderRegistries: Record<DocCategory, Record<string, MdxLoader>> = {
  spec: buildLoaderRegistry(specLoaders),
  components: buildLoaderRegistry(componentLoaders)
}

const resolvedCache = new Map<string, SpecRegistryEntry>()

export function SpecDoc({ id, category = 'spec', showHeader = true }: SpecDocProps) {
  const cacheKey = `${category}:${id}`
  const loader = loaderRegistries[category][id]
  const [entry, setEntry] = useState<SpecRegistryEntry | null>(() => resolvedCache.get(cacheKey) ?? null)

  useEffect(() => {
    const cached = resolvedCache.get(cacheKey)
    if (cached) {
      setEntry(cached)
      return
    }
    if (!loader) {
      setEntry(null)
      return
    }

    let cancelled = false
    setEntry(null)
    loader().then((mod) => {
      if (cancelled) return
      const loaded: SpecRegistryEntry = {
        id,
        Content: mod.default,
        frontmatter: mod.frontmatter ?? {}
      }
      resolvedCache.set(cacheKey, loaded)
      setEntry(loaded)
    })

    return () => {
      cancelled = true
    }
  }, [cacheKey, id, loader])

  const title = entry?.frontmatter.title || 'Pact Design'
  const { headings, activeId, onNavigate } = useDocHeadings(title, entry ? cacheKey : '')

  useEffect(() => {
    document.title = title === 'Pact Design'
      ? 'Pact Design · Design System'
      : `${title} | Pact Design`
  }, [title])

  if (!loader) {
    return (
      <div className="p-md bg-danger-subtle text-fg-danger-strong border border-danger-subtle rounded-xs text-body-sm">
        找不到文件「{id}」（<code>site/content/{category}/{id}.mdx</code>）。
      </div>
    )
  }

  if (!entry) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex-1 flex items-center justify-center py-2xl text-body-sm text-fg-subtle"
      >
        載入文件中…
      </div>
    )
  }

  const { Content, frontmatter } = entry
  const { eyebrow } = frontmatter

  return (
    <div className="flex-1 min-w-0 flex flex-col xl:flex-row gap-lg xl:gap-2xl items-stretch py-xl">
      <div className="flex-1 min-w-0 flex flex-col gap-lg sm:gap-xl px-sm sm:px-2xl">
        <MobileTableOfContents
          key={`${category}-${id}`}
          headings={headings}
          activeId={activeId}
          onNavigate={onNavigate}
        />

        {showHeader && (
          <header className="flex flex-col gap-xs pb-sm sm:pb-md border-b border-default">
            {eyebrow && (
              <span className="text-caption-md text-fg-primary uppercase">{eyebrow}</span>
            )}
            <h1 className="text-heading-lg sm:text-heading-xl-medium text-fg my-xs sm:my-sm wrap-break-word">
              {title}
            </h1>
          </header>
        )}

        <article className="flex flex-col gap-sm sm:gap-md text-body-md text-fg min-w-0">
          <MDXProvider components={mdxComponents}>
            <Content />
          </MDXProvider>
        </article>

        <DocFooter currentId={id} />
      </div>

      <TableOfContents
        headings={headings}
        activeId={activeId}
        onNavigate={onNavigate}
      />
    </div>
  )
}

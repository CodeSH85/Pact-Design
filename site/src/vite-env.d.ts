/// <reference types="vite/client" />

declare module 'virtual:uno.css' {}
declare module 'virtual:pact-theme.css' {}

declare module 'virtual:pact-search-index' {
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

  export const searchIndex: SearchDocumentEntry[]
  export default searchIndex
}

declare module '*.mdx' {
  import type { ComponentType } from 'react'
  import type { useMDXComponents } from '@mdx-js/react'

  export interface MdxFrontmatter {
    title?: string
    eyebrow?: string
    description?: string
    [key: string]: unknown
  }

  export const frontmatter: MdxFrontmatter
  const MDXContent: ComponentType<{ components?: ReturnType<typeof useMDXComponents> }>
  export default MDXContent
}

import { Children, cloneElement, isValidElement, type ReactElement, type ReactNode } from 'react'
import { type CollectionItemEntry } from '@pact-design/core/kernel'

export interface ExtractedCollectionItem extends CollectionItemEntry {
  label: ReactNode
}

export function extractTextFromNode(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') {
    return String(node)
  }
  if (Array.isArray(node)) {
    return node.map(extractTextFromNode).join('')
  }
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return extractTextFromNode(node.props.children)
  }
  return ''
}

export function resolveCollectionNodes<T>(
  items: Iterable<T> | undefined,
  children: ReactNode | ((item: T) => ReactNode)
): ReactNode {
  if (items !== undefined && typeof children === 'function') {
    return Array.from(items).map((item, idx) => {
      const rendered = (children as (item: T) => ReactNode)(item)
      if (isValidElement<{ id?: string | number }>(rendered) && rendered.key == null) {
        return cloneElement(rendered, { key: rendered.props.id ?? idx })
      }
      return rendered ?? idx
    })
  }
  return typeof children === 'function' ? null : children
}

export function extractCollectionItems(
  nodes: ReactNode,
  itemTypes?: ReadonlySet<unknown>
): ExtractedCollectionItem[] {
  const result: ExtractedCollectionItem[] = []

  const visit = (node: ReactNode) => {
    Children.forEach(node, (child) => {
      if (!isValidElement(child)) return
      const el = child as ReactElement<{
        id?: string | number
        textValue?: string
        disabled?: boolean
        children?: ReactNode
      }>

      const isTaggedItem = Boolean((el.type as { __pactCollectionItem?: boolean })?.__pactCollectionItem)
      const isMatchingItem = itemTypes ? itemTypes.has(el.type) || isTaggedItem : isTaggedItem

      if (isMatchingItem && el.props.id !== undefined) {
        const textValue = el.props.textValue ?? extractTextFromNode(el.props.children)
        result.push({
          id: String(el.props.id),
          textValue,
          disabled: Boolean(el.props.disabled),
          label: el.props.children
        })
        return
      }

      if (el.props.children) {
        visit(el.props.children)
      }
    })
  }

  visit(nodes)
  return result
}

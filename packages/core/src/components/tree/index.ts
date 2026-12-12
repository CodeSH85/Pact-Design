import { toggleCollectionSelection, type CollectionSelectionMode } from '../../kernel/collection.ts'
import { dataAttrs } from '../../kernel/dom.ts'
import { createStore, type CoreStore } from '../../kernel/store.ts'

export type TreeSelectionMode = CollectionSelectionMode

export interface TreeNodeEntry {
  id: string
  textValue: string
  level: number
  parentId: string | null
  hasChildren: boolean
  disabled?: boolean
  posInSet: number
  setSize: number
}

export interface TreeState {
  expandedKeys: string[]
  selectedKeys: string[]
}

export interface TreeCore {
  store: CoreStore<TreeState>
  setExpandedKeys: (keys: string[]) => void
  toggleExpand: (id: string) => string[]
  expand: (id: string) => string[]
  collapse: (id: string) => string[]
  setSelectedKeys: (keys: string[]) => void
  toggleSelect: (id: string, selectionMode: TreeSelectionMode, disallowEmptySelection?: boolean) => string[]
}

export function createTreeCore(options?: {
  defaultExpandedKeys?: string[]
  defaultSelectedKeys?: string[]
}): TreeCore {
  const store = createStore<TreeState>({
    expandedKeys: [...(options?.defaultExpandedKeys ?? [])],
    selectedKeys: [...(options?.defaultSelectedKeys ?? [])]
  })

  return {
    store,
    setExpandedKeys(keys) {
      store.setState((prev) => ({ ...prev, expandedKeys: [...keys] }))
    },
    toggleExpand(id) {
      const current = store.getState().expandedKeys
      const next = current.includes(id)
        ? current.filter((k) => k !== id)
        : [...current, id]
      store.setState((prev) => ({ ...prev, expandedKeys: next }))
      return next
    },
    expand(id) {
      const current = store.getState().expandedKeys
      if (current.includes(id)) return current
      const next = [...current, id]
      store.setState((prev) => ({ ...prev, expandedKeys: next }))
      return next
    },
    collapse(id) {
      const current = store.getState().expandedKeys
      if (!current.includes(id)) return current
      const next = current.filter((k) => k !== id)
      store.setState((prev) => ({ ...prev, expandedKeys: next }))
      return next
    },
    setSelectedKeys(keys) {
      store.setState((prev) => ({ ...prev, selectedKeys: [...keys] }))
    },
    toggleSelect(id, selectionMode, disallowEmptySelection = false) {
      const next = toggleCollectionSelection({
        current: store.getState().selectedKeys,
        id,
        selectionMode,
        disallowEmptySelection
      })
      store.setState((prev) => ({ ...prev, selectedKeys: next }))
      return next
    }
  }
}

export type TreeKeyAction =
  | { type: 'focus'; index: number }
  | { type: 'expand'; id: string }
  | { type: 'collapse'; id: string }
  | { type: 'select'; id: string }
  | null

function findNextEnabledTreeIndex(items: readonly TreeNodeEntry[], from: number, step: 1 | -1): number {
  let idx = from + step
  while (idx >= 0 && idx < items.length) {
    if (!items[idx].disabled) return idx
    idx += step
  }
  return -1
}

export function resolveTreeKeyAction(options: {
  key: string
  items: readonly TreeNodeEntry[]
  currentIndex: number
  expandedKeys: readonly string[]
  dir?: 'ltr' | 'rtl'
}): TreeKeyAction {
  const { key, items, currentIndex, expandedKeys, dir = 'ltr' } = options
  if (items.length === 0) return null

  const current = currentIndex >= 0 ? items[currentIndex] : undefined
  const expandKey = dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight'
  const collapseKey = dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft'

  if (key === 'ArrowDown') {
    const next = findNextEnabledTreeIndex(items, currentIndex, 1)
    return next >= 0 ? { type: 'focus', index: next } : null
  }
  if (key === 'ArrowUp') {
    const prev = findNextEnabledTreeIndex(items, currentIndex, -1)
    return prev >= 0 ? { type: 'focus', index: prev } : null
  }
  if (key === 'Home') {
    const first = items.findIndex((item) => !item.disabled)
    return first >= 0 ? { type: 'focus', index: first } : null
  }
  if (key === 'End') {
    for (let i = items.length - 1; i >= 0; i--) {
      if (!items[i].disabled) return { type: 'focus', index: i }
    }
    return null
  }

  if (!current || current.disabled) return null

  if (key === expandKey && current.hasChildren) {
    if (!expandedKeys.includes(current.id)) {
      return { type: 'expand', id: current.id }
    }
    const childIdx = items.findIndex((item, idx) => idx > currentIndex && item.parentId === current.id && !item.disabled)
    return childIdx >= 0 ? { type: 'focus', index: childIdx } : null
  }

  if (key === collapseKey) {
    if (current.hasChildren && expandedKeys.includes(current.id)) {
      return { type: 'collapse', id: current.id }
    }
    if (current.parentId) {
      const parentIdx = items.findIndex((item) => item.id === current.parentId && !item.disabled)
      return parentIdx >= 0 ? { type: 'focus', index: parentIdx } : null
    }
    return null
  }

  if (key === 'Enter' || key === ' ') {
    return { type: 'select', id: current.id }
  }

  return null
}

export function getTreeProps(options: {
  id?: string
  ariaLabel?: string
  ariaLabelledBy?: string
  selectionMode?: TreeSelectionMode
  empty?: boolean
}) {
  return {
    id: options.id,
    role: 'tree' as const,
    'aria-label': options.ariaLabel,
    'aria-labelledby': options.ariaLabelledBy,
    'aria-multiselectable': options.selectionMode === 'multiple' ? ('true' as const) : undefined,
    ...dataAttrs({
      empty: options.empty ? true : undefined
    })
  }
}

export function getTreeItemProps(options: {
  optionId: string
  level: number
  posInSet: number
  setSize: number
  hasChildren: boolean
  expanded: boolean
  selected: boolean
  focused: boolean
  disabled?: boolean
}) {
  return {
    id: options.optionId,
    role: 'treeitem' as const,
    tabIndex: options.disabled ? undefined : (options.focused ? 0 : -1),
    'aria-level': options.level,
    'aria-posinset': options.posInSet,
    'aria-setsize': options.setSize,
    'aria-expanded': options.hasChildren ? (options.expanded ? ('true' as const) : ('false' as const)) : undefined,
    'aria-selected': options.selected ? ('true' as const) : ('false' as const),
    'aria-disabled': options.disabled ? ('true' as const) : undefined,
    ...dataAttrs({
      focused: options.focused ? true : undefined
    })
  }
}

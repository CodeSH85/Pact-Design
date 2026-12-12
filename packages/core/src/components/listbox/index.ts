import {
  toggleCollectionSelection,
  type CollectionSelectionMode
} from '../../kernel/collection.ts'
import { dataAttrs } from '../../kernel/dom.ts'
import { createStore, type CoreStore } from '../../kernel/store.ts'

export type ListBoxSurface = 'plain' | 'bordered'

export interface ListBoxState {
  selectedKeys: readonly string[]
  focusedKey: string | null
}

export interface ListBoxCore {
  store: CoreStore<ListBoxState>
  setSelectedKeys: (keys: readonly string[]) => void
  setFocusedKey: (key: string | null) => void
  toggleKey: (id: string, selectionMode: CollectionSelectionMode, disallowEmptySelection?: boolean) => string[]
}

export function createListBoxCore(defaultValue: readonly string[] = []): ListBoxCore {
  const store = createStore<ListBoxState>({
    selectedKeys: [...defaultValue],
    focusedKey: null
  })

  return {
    store,
    setSelectedKeys(keys) {
      store.setState({ selectedKeys: [...keys] })
    },
    setFocusedKey(key) {
      if (store.getState().focusedKey === key) return
      store.setState({ focusedKey: key })
    },
    toggleKey(id, selectionMode, disallowEmptySelection = false) {
      const next = toggleCollectionSelection({
        current: store.getState().selectedKeys,
        id,
        selectionMode,
        disallowEmptySelection
      })
      store.setState({ selectedKeys: next })
      return next
    }
  }
}

export function getListBoxProps(options: {
  id?: string
  surface?: ListBoxSurface
  virtual?: boolean
  selectionMode?: CollectionSelectionMode
  disabled?: boolean
  ariaLabel?: string
  labelledBy?: string
} = {}) {
  return {
    id: options.id,
    role: 'listbox' as const,
    'aria-label': options.ariaLabel,
    'aria-labelledby': options.labelledBy,
    'aria-multiselectable': options.selectionMode === 'multiple' ? ('true' as const) : undefined,
    'aria-disabled': options.disabled ? ('true' as const) : undefined,
    ...dataAttrs({
      surface: options.surface ?? 'plain',
      virtual: options.virtual ? true : undefined
    })
  }
}

export function getListBoxOptionProps(options: {
  optionId: string
  selected: boolean
  focused: boolean
  disabled?: boolean
  tabIndex?: number
}) {
  return {
    id: options.optionId,
    role: 'option' as const,
    'aria-selected': options.selected ? ('true' as const) : ('false' as const),
    'aria-disabled': options.disabled ? ('true' as const) : undefined,
    tabIndex: options.tabIndex,
    ...dataAttrs({
      focused: options.focused ? true : undefined
    })
  }
}

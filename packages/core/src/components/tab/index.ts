import { dataAttrs } from '../../kernel/dom.ts'
import { createStore, type CoreStore } from '../../kernel/store.ts'

export type TabVariant = 'underline' | 'segmented' | 'pill'
export type TabSize = 'sm' | 'md' | 'lg'
export type TabOrientation = 'horizontal' | 'vertical'
export type TabActivationMode = 'automatic' | 'manual'

export interface TabPartIds {
  tabId: string
  panelId: string
}

export function createTabPartIds(baseId: string, itemId: string): TabPartIds {
  const safeKey = itemId.replace(/\s+/g, '-')
  return {
    tabId: `${baseId}-tab-${safeKey}`,
    panelId: `${baseId}-panel-${safeKey}`
  }
}

export interface TabsState {
  value: string | undefined
}

export interface TabsCore {
  store: CoreStore<TabsState>
  setValue: (value: string) => void
}

export function createTabsCore(defaultValue?: string): TabsCore {
  const store = createStore<TabsState>({ value: defaultValue })

  return {
    store,
    setValue(value) {
      if (store.getState().value === value) return
      store.setState({ value })
    }
  }
}

export function getTabsRootProps(options: { orientation?: TabOrientation } = {}) {
  return dataAttrs({
    orientation: options.orientation ?? 'horizontal'
  })
}

export function getTabListProps(options: {
  variant?: TabVariant
  size?: TabSize
  orientation?: TabOrientation
} = {}) {
  const orientation = options.orientation ?? 'horizontal'
  return {
    role: 'tablist' as const,
    'aria-orientation': orientation,
    ...dataAttrs({
      variant: options.variant ?? 'underline',
      size: options.size ?? 'md',
      orientation
    })
  }
}

export function getTabProps(options: {
  ids: TabPartIds
  selected: boolean
  disabled?: boolean
  variant?: TabVariant
  size?: TabSize
}) {
  return {
    id: options.ids.tabId,
    type: 'button' as const,
    role: 'tab' as const,
    'aria-selected': options.selected ? ('true' as const) : ('false' as const),
    'aria-controls': options.ids.panelId,
    'aria-disabled': options.disabled ? ('true' as const) : undefined,
    disabled: options.disabled ? true : undefined,
    tabIndex: options.selected ? 0 : -1,
    ...dataAttrs({
      variant: options.variant ?? 'underline',
      size: options.size ?? 'md'
    })
  }
}

export function getTabPanelProps(options: {
  ids: TabPartIds
  selected: boolean
}) {
  return {
    id: options.ids.panelId,
    role: 'tabpanel' as const,
    'aria-labelledby': options.ids.tabId,
    tabIndex: options.selected ? 0 : -1,
    hidden: !options.selected
  }
}

import { buildPartIds, dataAttrs } from '../../kernel/dom.ts'
import { createStore, type CoreStore } from '../../kernel/store.ts'

export type DisclosureVariant = 'bordered' | 'ghost'
export type DisclosureSize = 'sm' | 'md' | 'lg'
export type DisclosureIconPosition = 'start' | 'end'
export type DisclosurePanelIndent = boolean | 'sm' | 'md' | 'lg'
export type DisclosureGroupVariant = 'separated' | 'grouped'

export interface DisclosureIds {
  triggerId: string
  panelId: string
}

export function createDisclosureIds(baseId: string): DisclosureIds {
  const parts = buildPartIds(baseId, ['trigger', 'panel'] as const)
  return {
    triggerId: parts.trigger,
    panelId: parts.panel
  }
}

export function resolveDisclosureIndent(indent?: DisclosurePanelIndent): string | undefined {
  if (indent === true) return 'aligned'
  if (indent === 'sm' || indent === 'md' || indent === 'lg') return indent
  return undefined
}

export interface DisclosureState {
  open: boolean
}

export interface DisclosureCore {
  store: CoreStore<DisclosureState>
  setOpen: (nextOpen: boolean) => void
  toggle: () => boolean
}

export function createDisclosureCore(defaultOpen = false): DisclosureCore {
  const store = createStore<DisclosureState>({ open: defaultOpen })

  return {
    store,
    setOpen(nextOpen) {
      if (store.getState().open === nextOpen) return
      store.setState({ open: nextOpen })
    },
    toggle() {
      const next = !store.getState().open
      store.setState({ open: next })
      return next
    }
  }
}

export interface DisclosureGroupState {
  expandedKeys: readonly string[]
}

export interface DisclosureGroupCore {
  store: CoreStore<DisclosureGroupState>
  setExpandedKeys: (keys: readonly string[]) => void
  toggleKey: (key: string, multiple: boolean) => string[]
}

export function toggleDisclosureGroupKeys(
  currentKeys: readonly string[],
  key: string,
  multiple: boolean
): string[] {
  const isExpanded = currentKeys.includes(key)
  if (isExpanded) {
    return currentKeys.filter((item) => item !== key)
  }
  return multiple ? [...currentKeys, key] : [key]
}

export function createDisclosureGroupCore(defaultValue: readonly string[] = []): DisclosureGroupCore {
  const store = createStore<DisclosureGroupState>({
    expandedKeys: [...defaultValue]
  })

  return {
    store,
    setExpandedKeys(keys) {
      store.setState({ expandedKeys: [...keys] })
    },
    toggleKey(key, multiple) {
      const next = toggleDisclosureGroupKeys(store.getState().expandedKeys, key, multiple)
      store.setState({ expandedKeys: next })
      return next
    }
  }
}

export function getDisclosureRootProps(options: {
  variant?: DisclosureVariant
  size?: DisclosureSize
  grouped?: boolean
} = {}) {
  return dataAttrs({
    variant: options.variant ?? 'bordered',
    size: options.size ?? 'md',
    grouped: options.grouped ? true : undefined
  })
}

export function getDisclosureTriggerProps(options: {
  ids: DisclosureIds
  open: boolean
  disabled?: boolean
  iconPosition?: DisclosureIconPosition
}) {
  return {
    id: options.ids.triggerId,
    'aria-expanded': options.open ? ('true' as const) : ('false' as const),
    'aria-controls': options.ids.panelId,
    disabled: options.disabled ? true : undefined,
    ...dataAttrs({ 'icon-position': options.iconPosition ?? 'end' })
  }
}

export function getDisclosurePanelProps(options: {
  ids: DisclosureIds
  open: boolean
  indent?: DisclosurePanelIndent
}) {
  return {
    id: options.ids.panelId,
    role: 'region' as const,
    'aria-labelledby': options.ids.triggerId,
    hidden: !options.open,
    ...dataAttrs({ indent: resolveDisclosureIndent(options.indent) })
  }
}

export function getDisclosureGroupProps(options: { variant?: DisclosureGroupVariant } = {}) {
  return dataAttrs({
    variant: options.variant ?? 'separated'
  })
}

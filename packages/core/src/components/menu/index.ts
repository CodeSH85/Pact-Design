import { type CollectionSelectionMode } from '../../kernel/collection.ts'
import { dataAttrs } from '../../kernel/dom.ts'
import { type PactColor } from '../../utils/clearable.ts'

export type MenuItemColor = Extract<PactColor, 'neutral' | 'danger'>

export function getMenuProps(options: {
  id?: string
  ariaLabel?: string
  labelledBy?: string
} = {}) {
  return {
    id: options.id,
    role: 'menu' as const,
    'aria-label': options.ariaLabel,
    'aria-labelledby': options.labelledBy,
    tabIndex: -1
  }
}

export function getMenuItemProps(options: {
  optionId: string
  selectionMode?: CollectionSelectionMode
  selected?: boolean
  focused?: boolean
  disabled?: boolean
  color?: MenuItemColor
}) {
  const mode = options.selectionMode ?? 'none'
  const role = mode === 'single'
    ? ('menuitemradio' as const)
    : mode === 'multiple'
      ? ('menuitemcheckbox' as const)
      : ('menuitem' as const)

  return {
    id: options.optionId,
    role,
    'aria-checked': mode !== 'none' ? (options.selected ? ('true' as const) : ('false' as const)) : undefined,
    'aria-disabled': options.disabled ? ('true' as const) : undefined,
    tabIndex: options.disabled ? undefined : (options.focused ? 0 : -1),
    ...dataAttrs({
      color: options.color ?? 'neutral',
      focused: options.focused ? true : undefined
    })
  }
}

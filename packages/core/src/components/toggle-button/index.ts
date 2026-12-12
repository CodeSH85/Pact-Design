import { dataAttrs } from '../../kernel/dom.ts'
import { createStore, type CoreStore } from '../../kernel/store.ts'
import { type PactColor, type PactVariant, type SelectionMode } from '../../utils/clearable.ts'
import { type ButtonRadius, type ButtonSize } from '../button/index.ts'

export type ToggleButtonVariant = PactVariant
export type ToggleButtonColor = PactColor
export type ToggleButtonSize = ButtonSize
export type ToggleButtonRadius = ButtonRadius
export type ToggleButtonOrientation = 'horizontal' | 'vertical'

export interface ToggleButtonState {
  pressed: boolean
}

export interface ToggleButtonCore {
  store: CoreStore<ToggleButtonState>
  setPressed: (pressed: boolean) => void
  toggle: () => boolean
}

export function createToggleButtonCore(defaultPressed = false): ToggleButtonCore {
  const store = createStore<ToggleButtonState>({ pressed: defaultPressed })

  return {
    store,
    setPressed(pressed) {
      if (store.getState().pressed === pressed) return
      store.setState({ pressed })
    },
    toggle() {
      const next = !store.getState().pressed
      store.setState({ pressed: next })
      return next
    }
  }
}

export interface ToggleButtonGroupState {
  value: readonly string[]
}

export interface ToggleButtonGroupCore {
  store: CoreStore<ToggleButtonGroupState>
  setValue: (value: readonly string[]) => void
  toggleItem: (id: string, options: { selectionMode: SelectionMode; disallowEmptySelection: boolean }) => string[]
}

export function toggleButtonGroupValue(
  current: readonly string[],
  id: string,
  options: { selectionMode: SelectionMode; disallowEmptySelection: boolean }
): string[] {
  const isPressed = current.includes(id)
  if (isPressed) {
    if (options.disallowEmptySelection && current.length <= 1) {
      return [...current]
    }
    return current.filter((item) => item !== id)
  }
  return options.selectionMode === 'multiple' ? [...current, id] : [id]
}

export function createToggleButtonGroupCore(defaultValue: readonly string[] = []): ToggleButtonGroupCore {
  const store = createStore<ToggleButtonGroupState>({ value: [...defaultValue] })

  return {
    store,
    setValue(value) {
      store.setState({ value: [...value] })
    },
    toggleItem(id, options) {
      const next = toggleButtonGroupValue(store.getState().value, id, options)
      store.setState({ value: next })
      return next
    }
  }
}

export function getToggleButtonProps(options: {
  pressed: boolean
  disabled?: boolean
  variant?: ToggleButtonVariant
  color?: ToggleButtonColor
  size?: ToggleButtonSize
  radius?: ToggleButtonRadius
  icon?: boolean
}) {
  return {
    type: 'button' as const,
    'aria-pressed': options.pressed ? ('true' as const) : ('false' as const),
    disabled: options.disabled ? true : undefined,
    ...dataAttrs({
      variant: options.variant ?? 'outline',
      color: options.color ?? 'neutral',
      size: options.size ?? 'md',
      radius: options.radius,
      icon: options.icon ?? false
    })
  }
}

export function getToggleButtonGroupProps(options: {
  orientation?: ToggleButtonOrientation
  disabled?: boolean
} = {}) {
  const orientation = options.orientation ?? 'horizontal'
  return {
    role: 'group' as const,
    'aria-disabled': options.disabled ? ('true' as const) : undefined,
    ...dataAttrs({ orientation })
  }
}

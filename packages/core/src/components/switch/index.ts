import { dataAttrs } from '../../kernel/dom.ts'
import { createStore, type CoreStore } from '../../kernel/store.ts'

export type SwitchSize = 'sm' | 'md'

export interface SwitchState {
  checked: boolean
}

export interface SwitchCore {
  store: CoreStore<SwitchState>
  setChecked: (checked: boolean) => void
  toggle: () => boolean
}

export function createSwitchCore(defaultChecked = false): SwitchCore {
  const store = createStore<SwitchState>({ checked: defaultChecked })

  return {
    store,
    setChecked(checked) {
      if (store.getState().checked === checked) return
      store.setState({ checked })
    },
    toggle() {
      const next = !store.getState().checked
      store.setState({ checked: next })
      return next
    }
  }
}

export function getSwitchInputProps(options: {
  checked: boolean
  disabled?: boolean
  readOnly?: boolean
  required?: boolean
  name?: string
  value?: string
}) {
  return {
    type: 'checkbox' as const,
    role: 'switch' as const,
    checked: options.checked,
    'aria-checked': options.checked,
    disabled: options.disabled ? true : undefined,
    readOnly: options.readOnly ? true : undefined,
    required: options.required ? true : undefined,
    name: options.name,
    value: options.value
  }
}

export function getSwitchPartAttrs(size: SwitchSize = 'md') {
  return dataAttrs({ size })
}

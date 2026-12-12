import { buildPartIds, mergeAriaIds } from '../../kernel/dom.ts'
import { createStore, type CoreStore } from '../../kernel/store.ts'

export interface CheckboxGroupIds {
  labelId: string
  descriptionId: string
  errorId: string
}

export function createCheckboxGroupIds(baseId: string): CheckboxGroupIds {
  const parts = buildPartIds(baseId, ['label', 'description', 'error'] as const)
  return {
    labelId: parts.label,
    descriptionId: parts.description,
    errorId: parts.error
  }
}

export interface CheckboxState {
  checked: boolean
}

export interface CheckboxCore {
  store: CoreStore<CheckboxState>
  setChecked: (checked: boolean) => void
  toggle: () => boolean
}

export function createCheckboxCore(defaultChecked = false): CheckboxCore {
  const store = createStore<CheckboxState>({ checked: defaultChecked })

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

export interface CheckboxGroupState {
  value: readonly string[]
}

export interface CheckboxGroupCore {
  store: CoreStore<CheckboxGroupState>
  setValue: (value: readonly string[]) => void
  toggleItem: (itemValue: string, checked?: boolean) => string[]
}

export function toggleCheckboxGroupValue(
  current: readonly string[],
  itemValue: string,
  checked?: boolean
): string[] {
  const exists = current.includes(itemValue)
  const shouldSelect = checked ?? !exists
  if (shouldSelect && !exists) return [...current, itemValue]
  if (!shouldSelect && exists) return current.filter((item) => item !== itemValue)
  return [...current]
}

export function createCheckboxGroupCore(defaultValue: readonly string[] = []): CheckboxGroupCore {
  const store = createStore<CheckboxGroupState>({ value: [...defaultValue] })

  return {
    store,
    setValue(value) {
      store.setState({ value: [...value] })
    },
    toggleItem(itemValue, checked) {
      const next = toggleCheckboxGroupValue(store.getState().value, itemValue, checked)
      store.setState({ value: next })
      return next
    }
  }
}

export function getCheckboxInputProps(options: {
  checked: boolean
  indeterminate?: boolean
  disabled?: boolean
  readOnly?: boolean
  required?: boolean
  invalid?: boolean
  name?: string
  value?: string
}) {
  return {
    type: 'checkbox' as const,
    checked: options.checked,
    disabled: options.disabled ? true : undefined,
    readOnly: options.readOnly ? true : undefined,
    required: options.required ? true : undefined,
    name: options.name,
    value: options.value,
    'aria-checked': options.indeterminate ? ('mixed' as const) : options.checked,
    'aria-invalid': options.invalid ? ('true' as const) : undefined
  }
}

export function getCheckboxGroupProps(options: {
  ids: CheckboxGroupIds
  hasLabel?: boolean
  hasDescription?: boolean
  hasError?: boolean
  disabled?: boolean
  invalid?: boolean
}) {
  return {
    role: 'group' as const,
    'aria-labelledby': options.hasLabel ? options.ids.labelId : undefined,
    'aria-describedby': mergeAriaIds(
      options.hasError ? options.ids.errorId : undefined,
      options.hasDescription ? options.ids.descriptionId : undefined
    ),
    'aria-disabled': options.disabled ? ('true' as const) : undefined,
    'aria-invalid': options.invalid ? ('true' as const) : undefined
  }
}

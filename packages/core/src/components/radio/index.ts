import { buildPartIds, dataAttrs, mergeAriaIds } from '../../kernel/dom.ts'
import { createStore, type CoreStore } from '../../kernel/store.ts'

export type RadioOrientation = 'vertical' | 'horizontal'

export interface RadioGroupIds {
  labelId: string
  descriptionId: string
  errorId: string
}

export function createRadioGroupIds(baseId: string): RadioGroupIds {
  const parts = buildPartIds(baseId, ['label', 'description', 'error'] as const)
  return {
    labelId: parts.label,
    descriptionId: parts.description,
    errorId: parts.error
  }
}

export interface RadioGroupState {
  value: string | undefined
}

export interface RadioGroupCore {
  store: CoreStore<RadioGroupState>
  setValue: (value: string) => void
}

export function createRadioGroupCore(defaultValue?: string): RadioGroupCore {
  const store = createStore<RadioGroupState>({ value: defaultValue })

  return {
    store,
    setValue(value) {
      if (store.getState().value === value) return
      store.setState({ value })
    }
  }
}

export function getRadioGroupProps(options: {
  ids: RadioGroupIds
  orientation?: RadioOrientation
  hasLabel?: boolean
  hasDescription?: boolean
  hasError?: boolean
  disabled?: boolean
  required?: boolean
  invalid?: boolean
}) {
  const orientation: RadioOrientation = options.orientation ?? 'vertical'
  return {
    role: 'radiogroup' as const,
    'aria-orientation': orientation,
    'aria-labelledby': options.hasLabel ? options.ids.labelId : undefined,
    'aria-describedby': mergeAriaIds(
      options.hasError ? options.ids.errorId : undefined,
      options.hasDescription ? options.ids.descriptionId : undefined
    ),
    'aria-disabled': options.disabled ? ('true' as const) : undefined,
    'aria-required': options.required ? ('true' as const) : undefined,
    'aria-invalid': options.invalid ? ('true' as const) : undefined,
    ...dataAttrs({ orientation })
  }
}

export function getRadioItemsProps(options: { orientation?: RadioOrientation } = {}) {
  return dataAttrs({
    orientation: options.orientation ?? 'vertical'
  })
}

export function getRadioInputProps(options: {
  name: string
  value: string
  checked: boolean
  disabled?: boolean
  required?: boolean
}) {
  return {
    type: 'radio' as const,
    name: options.name,
    value: options.value,
    checked: options.checked,
    disabled: options.disabled ? true : undefined,
    required: options.required ? true : undefined
  }
}

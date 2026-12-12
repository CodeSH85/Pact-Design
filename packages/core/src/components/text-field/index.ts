import { createStore, type CoreStore } from '../../kernel/store.ts'
import { getFieldRootProps, type FieldRootOptions } from '../field/index.ts'

export interface TextFieldState {
  value: string
}

export interface TextFieldCore {
  store: CoreStore<TextFieldState>
  setValue: (nextValue: string) => void
  clear: () => void
}

export function createTextFieldCore(initialValue = ''): TextFieldCore {
  const store = createStore<TextFieldState>({ value: initialValue })

  return {
    store,
    setValue(nextValue) {
      store.setState({ value: nextValue })
    },
    clear() {
      store.setState({ value: '' })
    }
  }
}

export interface TextFieldClearVisibilityOptions {
  clearableEnabled: boolean
  disabled?: boolean
  readOnly?: boolean
  value: string
}

export function canShowTextFieldClear(options: TextFieldClearVisibilityOptions): boolean {
  return (
    options.clearableEnabled &&
    !options.disabled &&
    !options.readOnly &&
    options.value.length > 0
  )
}

export function getTextFieldRootProps(options: FieldRootOptions = {}) {
  return getFieldRootProps(options)
}

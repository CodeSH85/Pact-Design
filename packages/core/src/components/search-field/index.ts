import { dataAttrs } from '../../kernel/dom.ts'
import { getFieldRootProps, type FieldRootOptions } from '../field/index.ts'
import { createTextFieldCore, type TextFieldCore } from '../text-field/index.ts'

export type SearchFieldCore = TextFieldCore

export function createSearchFieldCore(initialValue = ''): SearchFieldCore {
  return createTextFieldCore(initialValue)
}

export interface SearchFieldRootOptions extends FieldRootOptions {
  empty: boolean
}

export function getSearchFieldRootProps(options: SearchFieldRootOptions) {
  return {
    ...getFieldRootProps(options),
    ...dataAttrs({ empty: options.empty ? true : undefined })
  }
}

export type SearchFieldKeyAction = 'clear' | 'submit' | null

export interface SearchFieldKeyOptions {
  key: string
  value: string
  disabled?: boolean
  readOnly?: boolean
}

export function resolveSearchFieldKeyAction(options: SearchFieldKeyOptions): SearchFieldKeyAction {
  if (options.disabled) return null

  if (options.key === 'Escape') {
    if (!options.readOnly && options.value.length > 0) {
      return 'clear'
    }
    return null
  }

  if (options.key === 'Enter') {
    return 'submit'
  }

  return null
}

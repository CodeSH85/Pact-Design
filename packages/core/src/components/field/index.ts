import { buildPartIds, dataAttrs, mergeAriaIds } from '../../kernel/dom.ts'
import { type ControlSize } from '../../utils/clearable.ts'

export type FieldSize = ControlSize

export interface FieldIds {
  inputId: string
  labelId: string
  descriptionId: string
  errorId: string
}

export function createFieldIds(baseId: string): FieldIds {
  const parts = buildPartIds(baseId, ['input', 'label', 'description', 'error'] as const)
  return {
    inputId: parts.input,
    labelId: parts.label,
    descriptionId: parts.description,
    errorId: parts.error
  }
}

export interface FieldRootOptions {
  disabled?: boolean
  invalid?: boolean
}

export function getFieldRootProps(options: FieldRootOptions = {}) {
  return {
    'aria-disabled': options.disabled ? ('true' as const) : undefined,
    ...dataAttrs({
      invalid: options.invalid ? true : undefined
    })
  }
}

export interface FieldGroupOptions {
  size?: FieldSize
  disabled?: boolean
  invalid?: boolean
}

export function getFieldGroupProps(options: FieldGroupOptions = {}) {
  return {
    role: 'group' as const,
    'aria-disabled': options.disabled ? ('true' as const) : undefined,
    'aria-invalid': options.invalid ? ('true' as const) : undefined,
    ...dataAttrs({
      size: options.size ?? 'md',
      invalid: options.invalid ? true : undefined
    })
  }
}

export interface FieldLabelOptions {
  ids: FieldIds
}

export function getFieldLabelProps(options: FieldLabelOptions) {
  return {
    id: options.ids.labelId,
    htmlFor: options.ids.inputId
  }
}

export interface FieldDescriptionOptions {
  ids: FieldIds
}

export function getFieldDescriptionProps(options: FieldDescriptionOptions) {
  return {
    id: options.ids.descriptionId
  }
}

export interface FieldErrorOptions {
  ids: FieldIds
}

export function getFieldErrorProps(options: FieldErrorOptions) {
  return {
    id: options.ids.errorId,
    role: 'alert' as const
  }
}

export interface FieldInputOptions {
  ids: FieldIds
  hasDescription?: boolean
  hasError?: boolean
  externalDescribedBy?: string
  disabled?: boolean
  readOnly?: boolean
  required?: boolean
  invalid?: boolean
}

export function getFieldInputProps(options: FieldInputOptions) {
  const describedBy = mergeAriaIds(
    options.hasError ? options.ids.errorId : undefined,
    options.hasDescription ? options.ids.descriptionId : undefined,
    options.externalDescribedBy
  )

  return {
    id: options.ids.inputId,
    'aria-describedby': describedBy,
    'aria-invalid': options.invalid ? ('true' as const) : undefined,
    'aria-required': options.required ? ('true' as const) : undefined,
    disabled: options.disabled ? true : undefined,
    readOnly: options.readOnly ? true : undefined,
    required: options.required ? true : undefined
  }
}

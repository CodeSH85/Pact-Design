import { buildPartIds, mergeAriaIds } from '../../kernel/dom.ts'
import { type SelectionMode } from '../../utils/clearable.ts'

export type ComboBoxSelectionMode = SelectionMode
export type ComboBoxMenuTrigger = 'focus' | 'input' | 'manual'

export interface ComboBoxIds {
  inputId: string
  labelId: string
  descriptionId: string
  errorId: string
  listboxId: string
}

export function createComboBoxIds(baseId: string): ComboBoxIds {
  const parts = buildPartIds(baseId, ['input', 'label', 'description', 'error', 'listbox'] as const)
  return {
    inputId: parts.input,
    labelId: parts.label,
    descriptionId: parts.description,
    errorId: parts.error,
    listboxId: parts.listbox
  }
}

export function getComboBoxInputProps(options: {
  ids: ComboBoxIds
  open: boolean
  activeDescendantId?: string
  disabled?: boolean
  readOnly?: boolean
  required?: boolean
  invalid?: boolean
  hasDescription?: boolean
  hasError?: boolean
  externalDescribedBy?: string
}) {
  return {
    id: options.ids.inputId,
    role: 'combobox' as const,
    'aria-autocomplete': 'list' as const,
    'aria-expanded': options.open ? ('true' as const) : ('false' as const),
    'aria-controls': options.open ? options.ids.listboxId : undefined,
    'aria-activedescendant': options.open ? options.activeDescendantId : undefined,
    'aria-describedby': mergeAriaIds(
      options.hasError ? options.ids.errorId : undefined,
      options.hasDescription ? options.ids.descriptionId : undefined,
      options.externalDescribedBy
    ),
    'aria-invalid': options.invalid ? ('true' as const) : undefined,
    'aria-required': options.required ? ('true' as const) : undefined,
    autoComplete: 'off' as const,
    disabled: options.disabled ? true : undefined,
    readOnly: options.readOnly ? true : undefined,
    required: options.required ? true : undefined
  }
}

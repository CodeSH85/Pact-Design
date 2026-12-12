import { buildPartIds, dataAttrs, mergeAriaIds } from '../../kernel/dom.ts'
import { type SelectionMode } from '../../utils/clearable.ts'

export type SelectSelectionMode = SelectionMode

export interface SelectIds {
  triggerId: string
  labelId: string
  valueId: string
  descriptionId: string
  errorId: string
  listboxId: string
}

export function createSelectIds(baseId: string): SelectIds {
  const parts = buildPartIds(baseId, ['trigger', 'label', 'value', 'description', 'error', 'listbox'] as const)
  return {
    triggerId: parts.trigger,
    labelId: parts.label,
    valueId: parts.value,
    descriptionId: parts.description,
    errorId: parts.error,
    listboxId: parts.listbox
  }
}

export function getSelectTriggerProps(options: {
  ids: SelectIds
  open: boolean
  disabled?: boolean
  invalid?: boolean
  hasClear?: boolean
  hasLabel?: boolean
  hasDescription?: boolean
  hasError?: boolean
  ariaLabel?: string
}) {
  return {
    id: options.ids.triggerId,
    type: 'button' as const,
    'aria-haspopup': 'listbox' as const,
    'aria-expanded': options.open ? ('true' as const) : ('false' as const),
    'aria-controls': options.open ? options.ids.listboxId : undefined,
    'aria-label': options.ariaLabel,
    'aria-labelledby': !options.ariaLabel && options.hasLabel
      ? mergeAriaIds(options.ids.labelId, options.ids.valueId)
      : undefined,
    'aria-describedby': mergeAriaIds(
      options.hasError ? options.ids.errorId : undefined,
      options.hasDescription ? options.ids.descriptionId : undefined
    ),
    'aria-invalid': options.invalid ? ('true' as const) : undefined,
    disabled: options.disabled ? true : undefined,
    ...dataAttrs({
      'has-clear': options.hasClear ? true : undefined,
      invalid: options.invalid ? true : undefined
    })
  }
}

export function getSelectValueProps(options: { isPlaceholder: boolean }) {
  return dataAttrs({
    placeholder: options.isPlaceholder ? true : undefined
  })
}

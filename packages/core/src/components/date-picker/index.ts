import { buildPartIds, dataAttrs, mergeAriaIds } from '../../kernel/dom.ts'

export interface DatePickerIds {
  labelId: string
  groupId: string
  descriptionId: string
  errorId: string
  dialogId: string
}

export function createDatePickerIds(baseId: string): DatePickerIds {
  const parts = buildPartIds(baseId, ['label', 'group', 'description', 'error', 'dialog'] as const)
  return {
    labelId: parts.label,
    groupId: parts.group,
    descriptionId: parts.description,
    errorId: parts.error,
    dialogId: parts.dialog
  }
}

export function getDatePickerGroupProps(options: {
  ids: DatePickerIds
  disabled?: boolean
  invalid?: boolean
  hasLabel?: boolean
  hasDescription?: boolean
  hasError?: boolean
  ariaLabel?: string
}) {
  return {
    id: options.ids.groupId,
    role: 'group' as const,
    'aria-label': options.ariaLabel,
    'aria-labelledby': !options.ariaLabel && options.hasLabel ? options.ids.labelId : undefined,
    'aria-describedby': mergeAriaIds(
      options.hasError ? options.ids.errorId : undefined,
      options.hasDescription ? options.ids.descriptionId : undefined
    ),
    'aria-disabled': options.disabled ? ('true' as const) : undefined,
    'aria-invalid': options.invalid ? ('true' as const) : undefined,
    ...dataAttrs({
      disabled: options.disabled ? true : undefined,
      invalid: options.invalid ? true : undefined
    })
  }
}

export function getDatePickerTriggerProps(options: {
  ids: DatePickerIds
  open: boolean
  disabled?: boolean
  ariaLabel?: string
}) {
  return {
    type: 'button' as const,
    'aria-label': options.ariaLabel ?? 'Open calendar',
    'aria-haspopup': 'dialog' as const,
    'aria-expanded': options.open ? ('true' as const) : ('false' as const),
    'aria-controls': options.open ? options.ids.dialogId : undefined,
    disabled: options.disabled ? true : undefined
  }
}

import { type ReactNode } from 'react'
import {
  resolveClearable as resolveCoreClearable,
  type ClearableOptions as CoreClearableOptions,
  type ClearableProp as CoreClearableProp,
  type ControlSize,
  type PactColor,
  type PactVariant,
  type ResolvedClearable as CoreResolvedClearable,
  type SelectionMode
} from '@pact-design/core/utils'
import { type IconSlot } from '../icons/types.ts'

export interface FieldValidationResult {
  isInvalid: boolean
  validationErrors: string[]
}

export type { ControlSize, PactColor, PactVariant, SelectionMode }

export function hasSelection(
  state: { value?: unknown, selectedKey?: unknown } | null | undefined
): boolean {
  if (!state) return false
  if (Array.isArray(state.value)) return state.value.length > 0
  return state.value != null || state.selectedKey != null
}

/**
 * Standard form field metadata props shared across input/picker controls and field groups.
 */
export interface FieldSharedProps {
  label?: ReactNode
  description?: ReactNode
  errorMessage?: ReactNode | ((validation: FieldValidationResult) => ReactNode)
}

/**
 * Supports both native HTML (`disabled`) and React Aria (`isDisabled`) conventions.
 */
export interface DisableableProps {
  disabled?: boolean
  isDisabled?: boolean
}

export function resolveDisabled(props: DisableableProps): boolean | undefined {
  return props.isDisabled ?? props.disabled
}

/**
 * Normalizes `disabled` / `isDisabled` into `isDisabled` while stripping `disabled`
 * so it never leaks onto wrapper DOM nodes. Omits `isDisabled` when undefined so
 * React Aria context values (e.g. ButtonContext) are not overridden.
 */
export function resolveDisableableProps<T extends DisableableProps>(
  props: T
): Omit<T, 'disabled' | 'isDisabled'> & { isDisabled?: boolean } {
  const { disabled, isDisabled, ...rest } = props
  const resolved = resolveDisabled({ disabled, isDisabled })
  return resolved !== undefined
    ? { ...rest, isDisabled: resolved }
    : rest
}

export type ClearableOptions = CoreClearableOptions<IconSlot>
export type ClearableProp = CoreClearableProp<IconSlot>
export type ResolvedClearable = CoreResolvedClearable<IconSlot>

export function resolveClearable(
  clearable: ClearableProp | undefined,
  defaultEnabled = false
): ResolvedClearable {
  return resolveCoreClearable(clearable, defaultEnabled)
}

/**
 * Shared label/description/disabled props for inline selection controls (Checkbox, Switch, Radio).
 */
export interface SelectionControlProps extends DisableableProps {
  label?: ReactNode
  description?: ReactNode
}

/**
 * Supports both HTML checkbox (`checked`, `defaultChecked`, `onCheckedChange`) and React Aria toggle props.
 */
export interface ToggleControlProps extends SelectionControlProps {
  checked?: boolean
  isSelected?: boolean
  defaultChecked?: boolean
  defaultSelected?: boolean
  onCheckedChange?: (isSelected: boolean) => void
  onChange?: (isSelected: boolean) => void
}

export function resolveToggleProps<T extends ToggleControlProps>(
  props: T
): Omit<
  T,
  'disabled' | 'isDisabled' | 'checked' | 'isSelected' | 'defaultChecked' | 'defaultSelected' | 'onCheckedChange' | 'onChange'
> & {
  isDisabled?: boolean
  isSelected?: boolean
  defaultSelected?: boolean
  onChange?: (isSelected: boolean) => void
} {
  const {
    disabled,
    isDisabled,
    checked,
    isSelected,
    defaultChecked,
    defaultSelected,
    onCheckedChange,
    onChange,
    ...rest
  } = props

  const resolvedDisabled = isDisabled ?? disabled
  const resolvedSelected = isSelected ?? checked
  const resolvedDefaultSelected = defaultSelected ?? defaultChecked
  const resolvedOnChange = onChange ?? onCheckedChange

  return {
    ...rest,
    ...(resolvedDisabled !== undefined ? { isDisabled: resolvedDisabled } : {}),
    ...(resolvedSelected !== undefined ? { isSelected: resolvedSelected } : {}),
    ...(resolvedDefaultSelected !== undefined ? { defaultSelected: resolvedDefaultSelected } : {}),
    ...(resolvedOnChange !== undefined ? { onChange: resolvedOnChange } : {})
  }
}

/**
 * Shared shorthand chrome props for overlay containers (Modal, Sheet).
 */
export interface OverlaySharedProps {
  trigger?: ReactNode
  title?: ReactNode
  description?: ReactNode
  footer?: ReactNode
  isDismissable?: boolean
}

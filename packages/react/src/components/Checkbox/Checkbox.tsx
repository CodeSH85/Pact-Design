import {
  createContext,
  forwardRef,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  type ChangeEvent,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode
} from 'react'
import { clsx } from 'clsx'
import {
  createCheckboxCore,
  createCheckboxGroupCore,
  createCheckboxGroupIds,
  getCheckboxGroupProps,
  getCheckboxInputProps,
  toggleCheckboxGroupValue,
  type CheckboxCore,
  type CheckboxGroupCore
} from '@pact-design/core/checkbox'
import { renderIcon, type IconSlot } from '../../icons/index.ts'
import { assignRef, HIDDEN_CONTROL_INPUT_STYLE, useCoreStore } from '../../internal/index.ts'
import { useFormFieldValidation } from '../Form/index.ts'

export interface CheckboxIcons {
  check?: IconSlot
  indeterminate?: IconSlot
}

interface CheckboxGroupContextValue {
  name?: string
  disabled?: boolean
  readOnly?: boolean
  invalid?: boolean
  isSelected?: (value: string) => boolean
  toggleValue?: (value: string, checked: boolean) => void
}

const CheckboxGroupContext = createContext<CheckboxGroupContextValue>({})

export interface CheckboxProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'onChange' | 'children'> {
  checked?: boolean
  defaultChecked?: boolean
  indeterminate?: boolean
  onCheckedChange?: (checked: boolean) => void
  disabled?: boolean
  readOnly?: boolean
  required?: boolean
  invalid?: boolean
  label?: ReactNode
  description?: ReactNode
  icons?: CheckboxIcons
  className?: string
  children?: ReactNode
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  {
    checked,
    defaultChecked = false,
    indeterminate = false,
    onCheckedChange,
    value,
    name,
    disabled,
    readOnly,
    required,
    invalid,
    label,
    description,
    icons,
    className,
    children,
    ...inputProps
  },
  ref
) {
  const group = useContext(CheckboxGroupContext)
  const inputRef = useRef<HTMLInputElement>(null)
  const coreRef = useRef<CheckboxCore | null>(null)
  if (!coreRef.current) {
    coreRef.current = createCheckboxCore(defaultChecked)
  }
  const coreState = useCoreStore(coreRef.current.store)

  const stringValue = value !== undefined ? String(value) : undefined
  const isInGroup = Boolean(group.isSelected && group.toggleValue && stringValue !== undefined)
  const isControlled = checked !== undefined
  const resolvedChecked = isControlled
    ? checked
    : isInGroup
      ? group.isSelected!(stringValue!)
      : coreState.checked

  const resolvedDisabled = Boolean(disabled ?? group.disabled)
  const resolvedReadOnly = Boolean(readOnly ?? group.readOnly)
  const resolvedInvalid = Boolean(invalid ?? group.invalid)

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.indeterminate = indeterminate
    }
  }, [indeterminate])

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (resolvedDisabled || resolvedReadOnly) return
    const next = event.target.checked
    if (isInGroup && !isControlled) {
      group.toggleValue!(stringValue!, next)
    } else if (!isControlled) {
      coreRef.current?.setChecked(next)
    }
    onCheckedChange?.(next)
  }

  const coreInputProps = getCheckboxInputProps({
    checked: resolvedChecked,
    indeterminate,
    disabled: resolvedDisabled,
    readOnly: resolvedReadOnly,
    required,
    invalid: resolvedInvalid,
    name: name ?? group.name,
    value: stringValue
  })

  const resolvedLabel = label ?? children

  return (
    <label className={clsx('pd-selection-control', 'pd-checkbox', className)}>
      <input
        ref={(node) => {
          inputRef.current = node
          assignRef(ref, node)
        }}
        {...coreInputProps}
        style={HIDDEN_CONTROL_INPUT_STYLE}
        onChange={handleChange}
        {...inputProps}
      />
      <span className="pd-checkbox-box" aria-hidden="true">
        {indeterminate
          ? renderIcon(icons?.indeterminate, 'indeterminate', 'pd-checkbox-icon')
          : resolvedChecked
            ? renderIcon(icons?.check, 'check', 'pd-checkbox-icon')
            : null}
      </span>

      {(resolvedLabel || description) && (
        <span className="pd-selection-control-content">
          {resolvedLabel && (
            <span className="pd-selection-control-label">
              {resolvedLabel}
            </span>
          )}
          {description && (
            <span className="pd-selection-control-description">
              {description}
            </span>
          )}
        </span>
      )}
    </label>
  )
})

export interface CheckboxGroupProps extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange'> {
  label?: ReactNode
  description?: ReactNode
  errorMessage?: ReactNode
  value?: string[]
  defaultValue?: string[]
  onValueChange?: (value: string[]) => void
  name?: string
  disabled?: boolean
  readOnly?: boolean
  invalid?: boolean
  children?: ReactNode
}

export function CheckboxGroup({
  label,
  description,
  errorMessage,
  value,
  defaultValue = [],
  onValueChange,
  name,
  disabled = false,
  readOnly = false,
  invalid,
  className,
  children,
  ...props
}: CheckboxGroupProps) {
  const { isInvalid, resolvedErrorMessage, clearFieldError } = useFormFieldValidation(name, invalid, errorMessage)
  const baseId = useId()
  const ids = useMemo(() => createCheckboxGroupIds(baseId), [baseId])

  const coreRef = useRef<CheckboxGroupCore | null>(null)
  if (!coreRef.current) {
    coreRef.current = createCheckboxGroupCore(defaultValue)
  }
  const coreState = useCoreStore(coreRef.current.store)
  const isControlled = value !== undefined
  const selectedValues = isControlled ? value : coreState.value

  const isSelected = (itemValue: string) => selectedValues.includes(itemValue)
  const toggleValue = (itemValue: string, nextChecked: boolean) => {
    if (disabled || readOnly) return
    clearFieldError()
    const next = isControlled
      ? toggleCheckboxGroupValue(selectedValues, itemValue, nextChecked)
      : coreRef.current!.toggleItem(itemValue, nextChecked)
    onValueChange?.(next)
  }

  const hasError = Boolean(resolvedErrorMessage)
  const groupProps = getCheckboxGroupProps({
    ids,
    hasLabel: Boolean(label),
    hasDescription: Boolean(description),
    hasError,
    disabled,
    invalid: isInvalid
  })

  return (
    <CheckboxGroupContext.Provider
      value={{
        name,
        disabled,
        readOnly,
        invalid: isInvalid,
        isSelected,
        toggleValue
      }}
    >
      <div
        {...groupProps}
        className={clsx('pd-checkbox-group', className)}
        {...props}
      >
        {label && (
          <span id={ids.labelId} className="pd-field-label">
            {label}
          </span>
        )}
        {description && (
          <span id={ids.descriptionId} className="pd-field-description">
            {description}
          </span>
        )}
        <div className="pd-checkbox-group-items">{children}</div>
        {hasError && (
          <span id={ids.errorId} role="alert" className="pd-field-error">
            {resolvedErrorMessage}
          </span>
        )}
      </div>
    </CheckboxGroupContext.Provider>
  )
}

export default Checkbox

import {
  createContext,
  forwardRef,
  useContext,
  useId,
  useMemo,
  useRef,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode
} from 'react'
import { clsx } from 'clsx'
import {
  createRadioGroupCore,
  createRadioGroupIds,
  getRadioGroupProps,
  getRadioInputProps,
  getRadioItemsProps,
  type RadioGroupCore,
  type RadioOrientation
} from '@pact-design/core/radio'
import { HIDDEN_CONTROL_INPUT_STYLE, useCoreStore } from '../../internal/index.ts'
import { useFormFieldValidation } from '../Form/index.ts'

export type { RadioOrientation }

interface RadioGroupContextValue {
  name: string
  value?: string
  disabled: boolean
  readOnly: boolean
  required: boolean
  selectValue: (nextValue: string) => void
}

const RadioGroupContext = createContext<RadioGroupContextValue>({
  name: '',
  disabled: false,
  readOnly: false,
  required: false,
  selectValue: () => {}
})

export interface RadioProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'value' | 'onChange' | 'children'> {
  value: string
  disabled?: boolean
  label?: ReactNode
  description?: ReactNode
  className?: string
  children?: ReactNode
}

export const Radio = forwardRef<HTMLInputElement, RadioProps>(function Radio(
  {
    value,
    disabled,
    label,
    description,
    className,
    children,
    ...inputProps
  },
  ref
) {
  const group = useContext(RadioGroupContext)
  const isSelected = group.value === value
  const resolvedDisabled = Boolean(disabled ?? group.disabled)

  const handleChange = () => {
    if (resolvedDisabled || group.readOnly) return
    group.selectValue(value)
  }

  const coreInputProps = getRadioInputProps({
    name: group.name,
    value,
    checked: isSelected,
    disabled: resolvedDisabled,
    required: group.required
  })

  const resolvedLabel = label ?? children

  return (
    <label className={clsx('pd-selection-control', 'pd-radio', className)}>
      <input
        ref={ref}
        {...coreInputProps}
        style={HIDDEN_CONTROL_INPUT_STYLE}
        onChange={handleChange}
        {...inputProps}
      />
      <span className="pd-radio-circle" aria-hidden="true">
        {isSelected && <span className="pd-radio-dot" />}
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

export interface RadioGroupProps extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange'> {
  label?: ReactNode
  description?: ReactNode
  errorMessage?: ReactNode
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  name?: string
  orientation?: RadioOrientation
  disabled?: boolean
  readOnly?: boolean
  required?: boolean
  invalid?: boolean
  children?: ReactNode
}

export function RadioGroup({
  label,
  description,
  errorMessage,
  value,
  defaultValue,
  onValueChange,
  name,
  orientation = 'vertical',
  disabled = false,
  readOnly = false,
  required = false,
  invalid,
  className,
  children,
  ...props
}: RadioGroupProps) {
  const { isInvalid, resolvedErrorMessage, clearFieldError } = useFormFieldValidation(name, invalid, errorMessage)
  const baseId = useId()
  const ids = useMemo(() => createRadioGroupIds(baseId), [baseId])
  const groupName = name ?? `radio-group-${baseId}`

  const coreRef = useRef<RadioGroupCore | null>(null)
  if (!coreRef.current) {
    coreRef.current = createRadioGroupCore(defaultValue)
  }
  const coreState = useCoreStore(coreRef.current.store)
  const isControlled = value !== undefined
  const currentValue = isControlled ? value : coreState.value

  const selectValue = (nextValue: string) => {
    if (disabled || readOnly) return
    clearFieldError()
    if (!isControlled) {
      coreRef.current?.setValue(nextValue)
    }
    onValueChange?.(nextValue)
  }

  const hasError = Boolean(resolvedErrorMessage)
  const groupProps = getRadioGroupProps({
    ids,
    orientation,
    hasLabel: Boolean(label),
    hasDescription: Boolean(description),
    hasError,
    disabled,
    required,
    invalid: isInvalid
  })

  return (
    <RadioGroupContext.Provider
      value={{
        name: groupName,
        value: currentValue,
        disabled,
        readOnly,
        required,
        selectValue
      }}
    >
      <div
        {...groupProps}
        className={clsx('pd-radio-group', className)}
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
        <div className="pd-radio-group-items" {...getRadioItemsProps({ orientation })}>
          {children}
        </div>
        {hasError && (
          <span id={ids.errorId} role="alert" className="pd-field-error">
            {resolvedErrorMessage}
          </span>
        )}
      </div>
    </RadioGroupContext.Provider>
  )
}

export default Radio

import {
  forwardRef,
  useContext,
  useId,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type HTMLAttributes,
  type ReactNode
} from 'react'
import { clsx } from 'clsx'
import { createFieldIds } from '@pact-design/core/field'
import {
  canShowTextFieldClear,
  createTextFieldCore,
  getTextFieldRootProps,
  type TextFieldCore
} from '@pact-design/core/text-field'
import { type IconSlot } from '../../icons/index.ts'
import { FieldChrome, FieldClearButton, useCoreStore, useOptionalCoreStore } from '../../internal/index.ts'
import { usePactConfig } from '../../provider/index.ts'
import { resolveClearable, type ClearableProp } from '../../utils/index.ts'
import {
  FieldContext,
  FieldGroup,
  type FieldSize,
  Input,
  type InputProps
} from '../Field/index.ts'
import { FormContext } from '../Form/index.ts'

export interface TextFieldIcons {
  clear?: IconSlot
}

export interface TextFieldProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'prefix'> {
  label?: ReactNode
  description?: ReactNode
  errorMessage?: ReactNode
  name?: string
  type?: InputProps['type']
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  disabled?: boolean
  readOnly?: boolean
  required?: boolean
  invalid?: boolean
  autoComplete?: string
  size?: FieldSize
  prefix?: ReactNode
  suffix?: ReactNode
  placeholder?: string
  clearable?: ClearableProp
  onClear?: () => void
  icons?: TextFieldIcons
  inputProps?: InputProps
  children?: ReactNode
}

export const TextField = forwardRef<HTMLDivElement, TextFieldProps>(function TextField(
  {
    label,
    description,
    errorMessage,
    name,
    type = 'text',
    value,
    defaultValue = '',
    onValueChange,
    disabled = false,
    readOnly = false,
    required = false,
    invalid,
    autoComplete,
    prefix,
    suffix,
    placeholder,
    size = 'md',
    clearable,
    onClear,
    icons,
    inputProps,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    className,
    children,
    ...props
  },
  ref
) {
  const { messages } = usePactConfig()
  const baseId = useId()
  const ids = useMemo(() => createFieldIds(baseId), [baseId])
  const inputRef = useRef<HTMLInputElement>(null)

  const coreRef = useRef<TextFieldCore | null>(null)
  if (!coreRef.current) {
    coreRef.current = createTextFieldCore(defaultValue)
  }
  const coreState = useCoreStore(coreRef.current.store)
  const isControlled = value !== undefined
  const currentValue = isControlled ? value : coreState.value

  const { validationCore } = useContext(FormContext)
  const formErrors = useOptionalCoreStore(validationCore?.store)
  const externalErrors = validationCore && formErrors ? validationCore.getFieldErrors(name) : []
  const [nativeError, setNativeError] = useState<string | null>(null)

  const combinedErrors = externalErrors.length > 0
    ? externalErrors
    : nativeError
      ? [nativeError]
      : []

  const isInvalid = invalid ?? combinedErrors.length > 0
  const resolvedErrorContent = isInvalid ? (errorMessage ?? (combinedErrors.length > 0 ? combinedErrors.join(' ') : undefined)) : undefined
  const hasError = Boolean(resolvedErrorContent)

  const resolvedClearable = resolveClearable(clearable, false)
  const showClear = canShowTextFieldClear({
    clearableEnabled: resolvedClearable.enabled,
    disabled,
    readOnly,
    value: currentValue
  })

  const updateValue = (nextValue: string) => {
    if (!isControlled) {
      coreRef.current?.setValue(nextValue)
    }
    if (nativeError) {
      setNativeError(null)
    }
    if (name && validationCore) {
      validationCore.clearFieldError(name)
    }
    onValueChange?.(nextValue)
  }

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    updateValue(event.target.value)
  }

  const handleInputInvalid = (event: FormEvent<HTMLInputElement>) => {
    setNativeError(event.currentTarget.validationMessage || messages.invalidValue)
  }

  const handleClear = () => {
    updateValue('')
    onClear?.()
    resolvedClearable.onClear?.()
    inputRef.current?.focus()
  }

  const rootProps = getTextFieldRootProps({ disabled, invalid: isInvalid })

  return (
    <FieldContext.Provider
      value={{
        ids,
        hasDescription: Boolean(description),
        hasError,
        errorMessages: combinedErrors,
        disabled,
        readOnly,
        required,
        invalid: isInvalid,
        name,
        type,
        value: currentValue,
        onInputChange: handleInputChange,
        onInputInvalid: handleInputInvalid
      }}
    >
      <div
        ref={ref}
        {...rootProps}
        className={clsx('pd-field', className)}
        {...props}
      >
        <FieldChrome
          label={label}
          description={description}
          errorMessage={resolvedErrorContent}
        >
          {children ?? (
            <FieldGroup
              size={size}
              className={clsx(showClear && !suffix && 'pd-field-group-compact-end')}
            >
              {prefix && <span className="pd-field-affix">{prefix}</span>}
              <Input
                ref={inputRef}
                placeholder={placeholder}
                autoComplete={autoComplete}
                aria-label={ariaLabel}
                aria-labelledby={ariaLabelledBy}
                {...inputProps}
              />
              {showClear && (
                <FieldClearButton
                  clearable={resolvedClearable}
                  fallbackIcon={icons?.clear}
                  onClick={handleClear}
                />
              )}
              {suffix && <span className="pd-field-affix">{suffix}</span>}
            </FieldGroup>
          )}
        </FieldChrome>
      </div>
    </FieldContext.Provider>
  )
})

export default TextField

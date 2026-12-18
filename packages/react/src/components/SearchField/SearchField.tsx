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
  type KeyboardEvent,
  type ReactNode
} from 'react'
import { clsx } from 'clsx'
import { createFieldIds } from '@pact-design/core/field'
import {
  createSearchFieldCore,
  getSearchFieldRootProps,
  resolveSearchFieldKeyAction,
  type SearchFieldCore
} from '@pact-design/core/search-field'
import { renderIcon, type IconSlot } from '../../icons/index.ts'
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

export interface SearchFieldIcons {
  search?: IconSlot
  clear?: IconSlot
}

export interface SearchFieldProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'onSubmit'> {
  label?: ReactNode
  description?: ReactNode
  errorMessage?: ReactNode
  name?: string
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  onSubmit?: (value: string) => void
  onClear?: () => void
  disabled?: boolean
  readOnly?: boolean
  required?: boolean
  invalid?: boolean
  size?: FieldSize
  placeholder?: string
  clearable?: ClearableProp
  icons?: SearchFieldIcons
  inputProps?: InputProps
}

export const SearchField = forwardRef<HTMLDivElement, SearchFieldProps>(function SearchField(
  {
    label,
    description,
    errorMessage,
    name,
    value,
    defaultValue = '',
    onValueChange,
    onSubmit,
    onClear,
    disabled = false,
    readOnly = false,
    required = false,
    invalid,
    placeholder,
    size = 'md',
    clearable,
    icons,
    inputProps,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    className,
    ...props
  },
  ref
) {
  const { messages } = usePactConfig()
  const resolvedPlaceholder = placeholder ?? messages.searchPlaceholder
  const baseId = useId()
  const ids = useMemo(() => createFieldIds(baseId), [baseId])
  const inputRef = useRef<HTMLInputElement>(null)

  const coreRef = useRef<SearchFieldCore | null>(null)
  if (!coreRef.current) {
    coreRef.current = createSearchFieldCore(defaultValue)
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
  const resolvedClearable = resolveClearable(clearable, true)
  const isEmpty = currentValue.length === 0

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

  const handleClear = () => {
    if (disabled || readOnly) return
    updateValue('')
    onClear?.()
    resolvedClearable.onClear?.()
    inputRef.current?.focus()
  }

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    updateValue(event.target.value)
  }

  const handleInputInvalid = (event: FormEvent<HTMLInputElement>) => {
    setNativeError(event.currentTarget.validationMessage || messages.invalidValue)
  }

  const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing || event.key === 'Process') return
    const action = resolveSearchFieldKeyAction({
      key: event.key,
      value: currentValue,
      disabled,
      readOnly
    })
    if (action === 'clear') {
      event.preventDefault()
      handleClear()
    } else if (action === 'submit') {
      if (onSubmit) {
        event.preventDefault()
        onSubmit(currentValue)
      }
    }
  }

  const rootProps = getSearchFieldRootProps({
    disabled,
    invalid: isInvalid,
    empty: isEmpty
  })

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
        type: 'search',
        value: currentValue,
        onInputChange: handleInputChange,
        onInputInvalid: handleInputInvalid,
        onInputKeyDown: handleInputKeyDown
      }}
    >
      <div
        ref={ref}
        {...rootProps}
        className={clsx('pd-field', 'pd-search-field', className)}
        {...props}
      >
        <FieldChrome
          label={label}
          description={description}
          errorMessage={resolvedErrorContent}
        >
          <FieldGroup
            size={size}
            className={clsx(resolvedClearable.enabled && 'pd-field-group-compact-end')}
          >
            {renderIcon(icons?.search, 'search', 'pd-search-field-icon')}
            <Input
              ref={inputRef}
              placeholder={resolvedPlaceholder}
              aria-label={ariaLabel}
              aria-labelledby={ariaLabelledBy}
              {...inputProps}
            />
            {resolvedClearable.enabled && !disabled && !readOnly && (
              <FieldClearButton
                clearable={resolvedClearable}
                fallbackIcon={icons?.clear}
                className="pd-search-field-clear"
                onClick={handleClear}
              />
            )}
          </FieldGroup>
        </FieldChrome>
      </div>
    </FieldContext.Provider>
  )
})

export default SearchField

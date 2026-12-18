import {
  createContext,
  useContext,
  useId,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode
} from 'react'
import { clsx } from 'clsx'
import { type CalendarDate, type DateValue } from '@pact-design/core/calendar'
import {
  applyDateSegmentDigit,
  buildDateSegments,
  clearDateSegment,
  dateValueToDraft,
  getDateSegmentProps,
  stepDateSegment,
  type DateSegmentDraft,
  type DateSegmentModel
} from '@pact-design/core/date-field'
import { createFieldIds } from '@pact-design/core/field'
import { dataAttrs, getDirection } from '@pact-design/core/kernel'
import { type IconSlot } from '../../icons/index.ts'
import { FieldClearButton } from '../../internal/index.ts'
import { usePactConfig } from '../../provider/index.ts'
import { resolveClearable, type ClearableProp } from '../../utils/index.ts'
import { FieldGroup, type FieldSize } from '../Field/index.ts'
import { useFormFieldValidation } from '../Form/index.ts'

export interface DateFieldIcons {
  clear?: IconSlot
}

export interface DateFieldContextValue {
  segments: DateSegmentModel[]
  disabled: boolean
  readOnly: boolean
  invalid: boolean
  onStepSegment: (type: 'year' | 'month' | 'day', delta: number) => void
  onDigitSegment: (type: 'year' | 'month' | 'day', digit: string) => boolean
  onClearSegment: (type: 'year' | 'month' | 'day') => void
  onResetEntered: () => void
  focusAdjacentSegment: (current: HTMLElement, direction: 1 | -1) => void
}

export const DateFieldContext = createContext<DateFieldContextValue | null>(null)

export interface DateSegmentProps extends HTMLAttributes<HTMLSpanElement> {
  segment: DateSegmentModel
}

export function DateSegment({ segment, className, onKeyDown, onBlur, ...props }: DateSegmentProps) {
  const ctx = useContext(DateFieldContext)
  const segProps = getDateSegmentProps({
    segment,
    disabled: ctx?.disabled,
    readOnly: ctx?.readOnly,
    invalid: ctx?.invalid
  })

  const handleKeyDown = (event: KeyboardEvent<HTMLSpanElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented || !ctx || !segment.isEditable || ctx.disabled || event.nativeEvent.isComposing || event.key === 'Process') return
    const type = segment.type as 'year' | 'month' | 'day'
    const dir = getDirection(event.currentTarget)

    if (event.key === 'ArrowRight') {
      event.preventDefault()
      ctx.onResetEntered()
      ctx.focusAdjacentSegment(event.currentTarget, dir === 'rtl' ? -1 : 1)
      return
    }
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      ctx.onResetEntered()
      ctx.focusAdjacentSegment(event.currentTarget, dir === 'rtl' ? 1 : -1)
      return
    }
    if (ctx.readOnly) return

    if (event.key === 'ArrowUp') {
      event.preventDefault()
      ctx.onResetEntered()
      ctx.onStepSegment(type, 1)
      return
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      ctx.onResetEntered()
      ctx.onStepSegment(type, -1)
      return
    }
    if (event.key === 'Backspace' || event.key === 'Delete') {
      event.preventDefault()
      ctx.onResetEntered()
      ctx.onClearSegment(type)
      return
    }
    if (/^[0-9]$/.test(event.key)) {
      event.preventDefault()
      const shouldAdvance = ctx.onDigitSegment(type, event.key)
      if (shouldAdvance) {
        ctx.focusAdjacentSegment(event.currentTarget, 1)
      }
    }
  }

  return (
    <span
      {...segProps}
      className={clsx('pd-date-segment', className)}
      onKeyDown={handleKeyDown}
      onBlur={(event) => {
        onBlur?.(event)
        ctx?.onResetEntered()
      }}
      {...props}
    >
      {segment.text}
    </span>
  )
}

export interface DateInputProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  children?: (segment: DateSegmentModel) => ReactNode
}

export function DateInput({ className, children, ...props }: DateInputProps) {
  const ctx = useContext(DateFieldContext)
  const segments = ctx?.segments ?? []

  return (
    <div className={clsx('pd-date-input', className)} {...props}>
      {segments.map((segment, index) => (
        <span key={`${segment.type}-${index}`} style={{ display: 'contents' }}>
          {children ? children(segment) : <DateSegment segment={segment} />}
        </span>
      ))}
    </div>
  )
}

export function useDateFieldController(options: {
  value?: DateValue | null
  defaultValue?: DateValue | null
  onValueChange?: (value: CalendarDate | null) => void
  locale?: string
  disabled: boolean
  readOnly: boolean
  invalid: boolean
  containerRef: { current: HTMLElement | null }
}) {
  const { locale: providerLocale } = usePactConfig()
  const resolvedLocale = options.locale ?? providerLocale ?? (typeof navigator !== 'undefined' ? navigator.language : 'en-US')
  const [uncontrolledValue, setUncontrolledValue] = useState<DateValue | null>(options.defaultValue ?? null)
  const isControlled = options.value !== undefined
  const currentValue = isControlled ? options.value : uncontrolledValue
  const [draft, setDraft] = useState<DateSegmentDraft>(() => dateValueToDraft(currentValue))
  const enteredRef = useRef('')

  const effectiveDraft = useMemo(
    () => (currentValue ? dateValueToDraft(currentValue) : draft),
    [currentValue, draft]
  )

  const segments = useMemo(
    () => buildDateSegments({ value: currentValue, draft: effectiveDraft, locale: resolvedLocale }),
    [currentValue, effectiveDraft, resolvedLocale]
  )

  const commit = (nextDraft: DateSegmentDraft, nextValue: CalendarDate | null) => {
    setDraft(nextDraft)
    if (!isControlled) {
      setUncontrolledValue(nextValue)
    }
    if (nextValue !== null || currentValue !== null) {
      options.onValueChange?.(nextValue)
    }
  }

  const clearAll = () => {
    enteredRef.current = ''
    setDraft({})
    if (!isControlled) {
      setUncontrolledValue(null)
    }
    options.onValueChange?.(null)
  }

  const setCompleteDate = (date: CalendarDate | null) => {
    enteredRef.current = ''
    setDraft(dateValueToDraft(date))
    if (!isControlled) {
      setUncontrolledValue(date)
    }
    options.onValueChange?.(date)
  }

  const focusAdjacentSegment = (current: HTMLElement, direction: 1 | -1) => {
    const container = options.containerRef.current
    if (!container) return
    const editable = Array.from(container.querySelectorAll<HTMLElement>('[role="spinbutton"]'))
    const idx = editable.indexOf(current)
    if (idx < 0) return
    const next = editable[idx + direction]
    next?.focus()
  }

  const contextValue: DateFieldContextValue = {
    segments,
    disabled: options.disabled,
    readOnly: options.readOnly,
    invalid: options.invalid,
    onStepSegment: (type, delta) => {
      const { nextDraft, nextValue } = stepDateSegment({ type, draft: effectiveDraft, delta })
      commit(nextDraft, nextValue)
    },
    onDigitSegment: (type, digit) => {
      const result = applyDateSegmentDigit({
        type,
        draft: effectiveDraft,
        digit,
        entered: enteredRef.current
      })
      enteredRef.current = result.nextEntered
      commit(result.nextDraft, result.nextValue)
      return result.advance
    },
    onClearSegment: (type) => {
      const { nextDraft, nextValue } = clearDateSegment({ type, draft: effectiveDraft })
      commit(nextDraft, nextValue)
    },
    onResetEntered: () => {
      enteredRef.current = ''
    },
    focusAdjacentSegment
  }

  return {
    currentValue,
    contextValue,
    clearAll,
    setCompleteDate
  }
}

export interface DateFieldProps<T extends DateValue = DateValue>
  extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange' | 'children'> {
  label?: ReactNode
  description?: ReactNode
  errorMessage?: ReactNode
  name?: string
  value?: T | null
  defaultValue?: T | null
  onValueChange?: (value: CalendarDate | null) => void
  disabled?: boolean
  readOnly?: boolean
  required?: boolean
  invalid?: boolean
  locale?: string
  size?: FieldSize
  clearable?: ClearableProp
  onClear?: () => void
  icons?: DateFieldIcons
  dateInputProps?: DateInputProps
  children?: ReactNode
}

export function DateField<T extends DateValue = DateValue>({
  label,
  description,
  errorMessage,
  name,
  value,
  defaultValue = null,
  onValueChange,
  disabled = false,
  readOnly = false,
  invalid,
  locale,
  size = 'md',
  clearable,
  onClear,
  icons,
  dateInputProps,
  className,
  'aria-label': ariaLabel,
  children,
  ...props
}: DateFieldProps<T>) {
  const baseId = useId()
  const ids = useMemo(() => createFieldIds(baseId), [baseId])
  const groupRef = useRef<HTMLDivElement>(null)
  const { isInvalid, resolvedErrorMessage, clearFieldError } = useFormFieldValidation(name, invalid, errorMessage)

  const controller = useDateFieldController({
    value,
    defaultValue,
    onValueChange: (next) => {
      clearFieldError()
      onValueChange?.(next)
    },
    locale,
    disabled,
    readOnly,
    invalid: isInvalid,
    containerRef: groupRef
  })

  const resolvedClearable = resolveClearable(clearable, false)
  const showClear = resolvedClearable.enabled && !disabled && !readOnly && controller.currentValue != null
  const hasError = Boolean(resolvedErrorMessage)

  const handleClear = () => {
    controller.clearAll()
    onClear?.()
    resolvedClearable.onClear?.()
  }

  return (
    <DateFieldContext.Provider value={controller.contextValue}>
      <div
        className={clsx('pd-field', className)}
        aria-disabled={disabled ? 'true' : undefined}
        {...dataAttrs({ invalid: isInvalid ? true : undefined })}
        {...props}
      >
        {label && (
          <span id={ids.labelId} className="pd-field-label">
            {label}
          </span>
        )}
        {name && (
          <input
            type="hidden"
            name={name}
            value={controller.currentValue ? controller.currentValue.toString() : ''}
          />
        )}
        {children ?? (
          <div ref={groupRef}>
            <FieldGroup
              size={size}
              disabled={disabled}
              invalid={isInvalid}
              aria-label={ariaLabel}
              aria-labelledby={!ariaLabel && label ? ids.labelId : undefined}
              className={clsx(resolvedClearable.enabled && 'pd-field-group-compact-end')}
            >
              <DateInput {...dateInputProps} />
              {showClear && (
                <FieldClearButton
                  clearable={resolvedClearable}
                  fallbackIcon={icons?.clear}
                  onClick={handleClear}
                />
              )}
            </FieldGroup>
          </div>
        )}
        {description && (
          <span id={ids.descriptionId} className="pd-field-description">
            {description}
          </span>
        )}
        {hasError && (
          <span id={ids.errorId} role="alert" className="pd-field-error">
            {resolvedErrorMessage}
          </span>
        )}
      </div>
    </DateFieldContext.Provider>
  )
}

export default DateField
export type { CalendarDate, DateSegmentModel, DateValue }

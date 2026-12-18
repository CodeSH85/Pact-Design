import {
  useId,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
  type MouseEvent,
  type ReactNode
} from 'react'
import { clsx } from 'clsx'
import { type CalendarDate, type DateValue } from '@pact-design/core/calendar'
import {
  createDatePickerIds,
  getDatePickerGroupProps,
  getDatePickerTriggerProps
} from '@pact-design/core/date-picker'
import { dataAttrs } from '@pact-design/core/kernel'
import { renderIcon, type IconSlot } from '../../icons/index.ts'
import { Dialog } from '../../internal/Dialog/index.ts'
import { FieldClearButton } from '../../internal/index.ts'
import { usePactConfig } from '../../provider/index.ts'
import { resolveClearable, type ClearableProp } from '../../utils/index.ts'
import { Button } from '../Button/index.ts'
import {
  Calendar,
  CalendarCell,
  CalendarGrid,
  CalendarGridBody,
  CalendarGridHeader,
  CalendarHeaderCell,
  CalendarHeading,
  type CalendarCellProps,
  type CalendarIcons,
  type CalendarProps
} from '../Calendar/index.ts'
import {
  DateFieldContext,
  DateInput,
  useDateFieldController,
  type DateInputProps
} from '../DateField/DateField.tsx'
import { FieldGroup, type FieldSize } from '../Field/index.ts'
import { useFormFieldValidation } from '../Form/index.ts'
import { PopoverContent, type PopoverContentProps } from '../Popover/index.ts'

export {
  Calendar,
  CalendarCell,
  CalendarGrid,
  CalendarGridBody,
  CalendarGridHeader,
  CalendarHeaderCell,
  CalendarHeading,
  type CalendarCellProps,
  type CalendarIcons,
  type CalendarProps
}

export interface DatePickerIcons {
  calendar?: IconSlot
  clear?: IconSlot
}

export type DatePickerPopoverProps = Omit<PopoverContentProps, 'open' | 'onOpenChange' | 'triggerRef'>

export interface DatePickerProps<T extends DateValue = DateValue>
  extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange' | 'children'> {
  label?: ReactNode
  description?: ReactNode
  errorMessage?: ReactNode
  name?: string
  value?: T | null
  defaultValue?: T | null
  onValueChange?: (value: CalendarDate | null) => void
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  minValue?: DateValue | null
  maxValue?: DateValue | null
  isDateUnavailable?: (date: DateValue) => boolean
  disabled?: boolean
  readOnly?: boolean
  required?: boolean
  invalid?: boolean
  locale?: string
  size?: FieldSize
  clearable?: ClearableProp
  onClear?: () => void
  icons?: DatePickerIcons
  dateInputProps?: DateInputProps
  popoverProps?: DatePickerPopoverProps
  calendarProps?: Partial<CalendarProps<T>>
  children?: ReactNode
}

export function DatePicker<T extends DateValue = DateValue>({
  label,
  description,
  errorMessage,
  name,
  value,
  defaultValue = null,
  onValueChange,
  open,
  defaultOpen = false,
  onOpenChange,
  minValue,
  maxValue,
  isDateUnavailable,
  disabled = false,
  readOnly = false,
  invalid,
  locale,
  size = 'md',
  clearable,
  onClear,
  icons,
  dateInputProps,
  popoverProps,
  calendarProps,
  className,
  'aria-label': ariaLabel,
  children,
  ...props
}: DatePickerProps<T>) {
  const { messages } = usePactConfig()
  const { isInvalid, resolvedErrorMessage, clearFieldError } = useFormFieldValidation(name, invalid, errorMessage)
  const baseId = useId()
  const ids = useMemo(() => createDatePickerIds(baseId), [baseId])
  const groupRef = useRef<HTMLDivElement>(null)
  const triggerBtnRef = useRef<HTMLButtonElement>(null)

  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen)
  const isOpenControlled = open !== undefined
  const isOpen = !disabled && !readOnly && (isOpenControlled ? open : uncontrolledOpen)

  const setOpenState = (next: boolean) => {
    if ((disabled || readOnly) && next) return
    if (!isOpenControlled) setUncontrolledOpen(next)
    onOpenChange?.(next)
  }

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

  const handleGroupClick = (event: MouseEvent<HTMLDivElement>) => {
    if (disabled || readOnly) return
    const target = event.target as HTMLElement | null
    if (target?.closest('.pd-date-segment') || target?.closest('button')) return
    if (!isOpen) setOpenState(true)
  }

  const handleClear = () => {
    controller.clearAll()
    onClear?.()
    resolvedClearable.onClear?.()
  }

  const groupAria = getDatePickerGroupProps({
    ids,
    disabled,
    invalid: isInvalid,
    hasLabel: Boolean(label),
    hasDescription: Boolean(description),
    hasError,
    ariaLabel
  })

  const triggerProps = getDatePickerTriggerProps({
    ids,
    open: isOpen,
    disabled: disabled || readOnly,
    ariaLabel: messages.openCalendar
  })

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
          <>
            <div ref={groupRef}>
              <FieldGroup
                size={size}
                disabled={disabled}
                invalid={isInvalid}
                {...groupAria}
                className="pd-field-group-compact-end pd-field-group-between"
                onClick={handleGroupClick}
              >
                <DateInput {...dateInputProps} />
                <span className="pd-field-actions">
                  {showClear && (
                    <FieldClearButton
                      clearable={resolvedClearable}
                      fallbackIcon={icons?.clear}
                      onClick={handleClear}
                    />
                  )}
                  <Button
                    ref={triggerBtnRef}
                    variant="ghost"
                    color="neutral"
                    size="xs"
                    radius="2xs"
                    icon
                    className="pd-field-button"
                    {...triggerProps}
                    onClick={() => setOpenState(!isOpen)}
                  >
                    {renderIcon(icons?.calendar, 'calendar', 'pd-field-icon')}
                  </Button>
                </span>
              </FieldGroup>
            </div>

            <PopoverContent
              open={isOpen}
              onOpenChange={setOpenState}
              triggerRef={groupRef}
              placement="bottom-start"
              {...popoverProps}
            >
              <Dialog id={ids.dialogId} aria-label={messages.calendar} className="pd-date-picker-dialog">
                <Calendar
                  value={controller.currentValue}
                  onValueChange={(nextDate) => {
                    controller.setCompleteDate(nextDate)
                    setOpenState(false)
                    triggerBtnRef.current?.focus()
                  }}
                  minValue={minValue}
                  maxValue={maxValue}
                  isDateUnavailable={isDateUnavailable}
                  disabled={disabled}
                  readOnly={readOnly}
                  invalid={isInvalid}
                  locale={locale}
                  {...calendarProps}
                />
              </Dialog>
            </PopoverContent>
          </>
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

export default DatePicker
export type { CalendarDate, DateValue }

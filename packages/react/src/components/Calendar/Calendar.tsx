import {
  Fragment,
  createContext,
  useContext,
  useId,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
  type TableHTMLAttributes,
  type ThHTMLAttributes
} from 'react'
import { clsx } from 'clsx'
import {
  CalendarDate,
  formatCalendarCellLabel,
  formatCalendarHeading,
  getCalendarCellProps,
  getCalendarGridProps,
  getCalendarMonthMatrix,
  getCalendarWeekdayNames,
  getLocalTimeZone,
  isDateOutOfBounds,
  isSameDay,
  isSameMonth,
  isToday,
  normalizeCalendarDate,
  resolveCalendarKeyDate,
  startOfMonth,
  today,
  type CalendarFirstDayOfWeek,
  type DateValue
} from '@pact-design/core/calendar'
import { getDirection } from '@pact-design/core/kernel'
import { renderIcon, type IconSlot } from '../../icons/index.ts'
import { usePactConfig } from '../../provider/index.ts'
import { Button } from '../Button/index.ts'

export interface CalendarIcons {
  previous?: IconSlot
  next?: IconSlot
}

interface CalendarContextValue {
  headingId: string
  locale: string
  timeZone: string
  firstDayOfWeek?: CalendarFirstDayOfWeek
  visibleMonth: CalendarDate
  selectedDate: CalendarDate | null
  focusedDate: CalendarDate
  minValue?: DateValue | null
  maxValue?: DateValue | null
  disabled: boolean
  readOnly: boolean
  invalid: boolean
  isDateUnavailable?: (date: DateValue) => boolean
  selectDate: (date: CalendarDate) => void
  focusDate: (date: CalendarDate) => void
  navigateMonth: (delta: number) => void
  registerGridElement: (el: HTMLTableElement | null) => void
}

const CalendarContext = createContext<CalendarContextValue | null>(null)

function useCalendarContext(): CalendarContextValue {
  const ctx = useContext(CalendarContext)
  if (!ctx) {
    throw new Error('Calendar subcomponents must be rendered inside <Calendar>.')
  }
  return ctx
}

export interface CalendarCellProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  date: CalendarDate
  children?: ReactNode
}

export function CalendarCell({ date, className, onClick, onKeyDown, children, ...props }: CalendarCellProps) {
  const ctx = useCalendarContext()
  const calDate = normalizeCalendarDate(date) ?? date
  const isSelected = ctx.selectedDate ? isSameDay(calDate, ctx.selectedDate) : false
  const isFocused = isSameDay(calDate, ctx.focusedDate)
  const outOfBounds = isDateOutOfBounds(calDate, ctx.minValue, ctx.maxValue)
  const unavailable = Boolean(ctx.isDateUnavailable?.(calDate))
  const isDisabled = ctx.disabled || outOfBounds
  const outsideMonth = !isSameMonth(calDate, ctx.visibleMonth)
  const ariaLabel = formatCalendarCellLabel(calDate, ctx.locale, ctx.timeZone)

  const cellProps = getCalendarCellProps({
    date: calDate,
    visibleMonth: ctx.visibleMonth,
    selected: isSelected,
    focused: isFocused,
    today: isToday(calDate, ctx.timeZone),
    disabled: isDisabled,
    unavailable,
    invalid: ctx.invalid && isSelected,
    ariaLabel
  })

  const handleActivate = () => {
    if (isDisabled || unavailable || outsideMonth || ctx.readOnly) return
    ctx.focusDate(calDate)
    ctx.selectDate(calDate)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented) return

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      handleActivate()
      return
    }

    const nextDate = resolveCalendarKeyDate({
      focusedDate: calDate,
      key: event.key,
      shiftKey: event.shiftKey,
      locale: ctx.locale,
      dir: getDirection(event.currentTarget),
      firstDayOfWeek: ctx.firstDayOfWeek,
      minValue: ctx.minValue,
      maxValue: ctx.maxValue
    })
    if (nextDate) {
      event.preventDefault()
      ctx.focusDate(nextDate)
    }
  }

  return (
    <td role="gridcell" aria-selected={isSelected ? 'true' : undefined}>
      <div
        {...cellProps}
        data-date={calDate.toString()}
        className={clsx('pd-calendar-cell', className)}
        onClick={(event) => {
          onClick?.(event)
          if (!event.defaultPrevented) handleActivate()
        }}
        onKeyDown={handleKeyDown}
        {...props}
      >
        {children ?? calDate.day}
      </div>
    </td>
  )
}

export interface CalendarHeadingProps extends HTMLAttributes<HTMLHeadingElement> {
  children?: ReactNode
}

export function CalendarHeading({ className, children, ...props }: CalendarHeadingProps) {
  const ctx = useCalendarContext()
  const label = formatCalendarHeading(ctx.visibleMonth, ctx.locale, ctx.timeZone)

  return (
    <h2 id={ctx.headingId} aria-live="polite" className={clsx('pd-calendar-heading', className)} {...props}>
      {children ?? label}
    </h2>
  )
}

export interface CalendarHeaderCellProps extends ThHTMLAttributes<HTMLTableCellElement> {
  children?: ReactNode
}

export function CalendarHeaderCell({ className, children, ...props }: CalendarHeaderCellProps) {
  return (
    <th scope="col" className={clsx('pd-calendar-header-cell', className)} {...props}>
      {children}
    </th>
  )
}

export interface CalendarGridHeaderProps extends Omit<HTMLAttributes<HTMLTableSectionElement>, 'children'> {
  children: (day: string) => ReactNode
}

export function CalendarGridHeader({ className, children, ...props }: CalendarGridHeaderProps) {
  const ctx = useCalendarContext()
  const weekdays = useMemo(
    () => getCalendarWeekdayNames(ctx.locale, ctx.timeZone, ctx.firstDayOfWeek),
    [ctx.locale, ctx.timeZone, ctx.firstDayOfWeek]
  )

  return (
    <thead className={clsx(className)} {...props}>
      <tr>
        {weekdays.map((day, index) => (
          <Fragment key={`${day}-${index}`}>
            {children(day)}
          </Fragment>
        ))}
      </tr>
    </thead>
  )
}

export interface CalendarGridBodyProps extends Omit<HTMLAttributes<HTMLTableSectionElement>, 'children'> {
  children: (date: CalendarDate) => ReactNode
}

export function CalendarGridBody({ className, children, ...props }: CalendarGridBodyProps) {
  const ctx = useCalendarContext()
  const weeks = useMemo(
    () => getCalendarMonthMatrix(ctx.visibleMonth, ctx.locale, ctx.firstDayOfWeek),
    [ctx.visibleMonth, ctx.locale, ctx.firstDayOfWeek]
  )

  return (
    <tbody className={clsx(className)} {...props}>
      {weeks.map((week, wIdx) => (
        <tr key={`week-${wIdx}`}>
          {week.map((date) => (
            <Fragment key={date.toString()}>
              {children(date)}
            </Fragment>
          ))}
        </tr>
      ))}
    </tbody>
  )
}

export interface CalendarGridProps extends TableHTMLAttributes<HTMLTableElement> {
  children?: ReactNode
}

export function CalendarGrid({ className, children, ...props }: CalendarGridProps) {
  const ctx = useCalendarContext()
  const gridProps = getCalendarGridProps({
    ariaLabelledBy: ctx.headingId,
    disabled: ctx.disabled
  })

  return (
    <table
      ref={ctx.registerGridElement}
      {...gridProps}
      className={clsx('pd-calendar-grid', className)}
      {...props}
    >
      {children ?? (
        <>
          <CalendarGridHeader>
            {(day) => <CalendarHeaderCell>{day}</CalendarHeaderCell>}
          </CalendarGridHeader>
          <CalendarGridBody>
            {(date) => <CalendarCell date={date} />}
          </CalendarGridBody>
        </>
      )}
    </table>
  )
}

export interface CalendarProps<T extends DateValue = DateValue>
  extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange' | 'children'> {
  value?: T | null
  defaultValue?: T | null
  onValueChange?: (value: CalendarDate) => void
  focusedValue?: DateValue
  defaultFocusedValue?: DateValue
  onFocusChange?: (value: CalendarDate) => void
  minValue?: DateValue | null
  maxValue?: DateValue | null
  isDateUnavailable?: (date: DateValue) => boolean
  disabled?: boolean
  readOnly?: boolean
  invalid?: boolean
  locale?: string
  firstDayOfWeek?: CalendarFirstDayOfWeek
  icons?: CalendarIcons
  children?: ReactNode
}

export function Calendar<T extends DateValue = DateValue>({
  value,
  defaultValue = null,
  onValueChange,
  focusedValue,
  defaultFocusedValue,
  onFocusChange,
  minValue,
  maxValue,
  isDateUnavailable,
  disabled = false,
  readOnly = false,
  invalid = false,
  locale,
  firstDayOfWeek,
  icons,
  className,
  'aria-label': ariaLabel,
  children,
  ...props
}: CalendarProps<T>) {
  const { locale: providerLocale, messages } = usePactConfig()
  const headingId = useId()
  const timeZone = useMemo(() => getLocalTimeZone(), [])
  const resolvedLocale = locale ?? providerLocale ?? (typeof navigator !== 'undefined' ? navigator.language : 'en-US')
  const resolvedAriaLabel = ariaLabel ?? messages.calendar
  const gridRef = useRef<HTMLTableElement | null>(null)

  const [uncontrolledValue, setUncontrolledValue] = useState<CalendarDate | null>(
    () => normalizeCalendarDate(defaultValue)
  )
  const isValueControlled = value !== undefined
  const selectedDate = isValueControlled ? normalizeCalendarDate(value) : uncontrolledValue

  const [uncontrolledFocused, setUncontrolledFocused] = useState<CalendarDate>(
    () => normalizeCalendarDate(defaultFocusedValue) ?? selectedDate ?? today(timeZone)
  )
  const currentFocused = focusedValue
    ? (normalizeCalendarDate(focusedValue) ?? uncontrolledFocused)
    : uncontrolledFocused
  const visibleMonth = useMemo(() => startOfMonth(currentFocused), [currentFocused])

  const focusDate = (next: CalendarDate, moveDomFocus = true) => {
    if (!focusedValue) {
      setUncontrolledFocused(next)
    }
    onFocusChange?.(next)
    if (moveDomFocus) {
      const existing = gridRef.current?.querySelector<HTMLElement>(`[data-date="${next.toString()}"]`)
      if (existing && isSameMonth(next, visibleMonth)) {
        existing.focus()
      } else {
        requestAnimationFrame(() => {
          const cell = gridRef.current?.querySelector<HTMLElement>(`[data-date="${next.toString()}"]`)
          cell?.focus()
        })
      }
    }
  }

  const selectDate = (next: CalendarDate) => {
    if (disabled || readOnly) return
    if (!isValueControlled) {
      setUncontrolledValue(next)
    }
    onValueChange?.(next)
  }

  const navigateMonth = (delta: number) => {
    if (disabled) return
    const nextMonth = visibleMonth.add({ months: delta })
    focusDate(nextMonth, false)
  }

  const prevMonthDisabled = Boolean(
    disabled || (minValue && startOfMonth(visibleMonth).compare(startOfMonth(normalizeCalendarDate(minValue)!)) <= 0)
  )
  const nextMonthDisabled = Boolean(
    disabled || (maxValue && startOfMonth(visibleMonth).compare(startOfMonth(normalizeCalendarDate(maxValue)!)) >= 0)
  )

  return (
    <CalendarContext.Provider
      value={{
        headingId,
        locale: resolvedLocale,
        timeZone,
        firstDayOfWeek,
        visibleMonth,
        selectedDate,
        focusedDate: currentFocused,
        minValue,
        maxValue,
        disabled,
        readOnly,
        invalid,
        isDateUnavailable,
        selectDate,
        focusDate,
        navigateMonth,
        registerGridElement: (el) => {
          gridRef.current = el
        }
      }}
    >
      <div
        role="application"
        aria-label={resolvedAriaLabel}
        aria-disabled={disabled ? 'true' : undefined}
        className={clsx('pd-calendar', className)}
        {...props}
      >
        {children ?? (
          <>
            <header className="pd-calendar-header">
              <Button
                variant="ghost"
                color="neutral"
                size="xs"
                radius="xs"
                icon
                disabled={prevMonthDisabled}
                aria-label={messages.previousMonth}
                className="pd-calendar-nav-btn"
                onClick={() => navigateMonth(-1)}
              >
                {renderIcon(icons?.previous, 'chevronLeft', 'pd-calendar-nav-icon')}
              </Button>
              <CalendarHeading />
              <Button
                variant="ghost"
                color="neutral"
                size="xs"
                radius="xs"
                icon
                disabled={nextMonthDisabled}
                aria-label={messages.nextMonth}
                className="pd-calendar-nav-btn"
                onClick={() => navigateMonth(1)}
              >
                {renderIcon(icons?.next, 'chevronRight', 'pd-calendar-nav-icon')}
              </Button>
            </header>
            <CalendarGrid />
          </>
        )}
      </div>
    </CalendarContext.Provider>
  )
}

export type { CalendarFirstDayOfWeek, DateValue }
export default Calendar

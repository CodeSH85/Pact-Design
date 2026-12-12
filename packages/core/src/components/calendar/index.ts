import {
  CalendarDate,
  endOfMonth,
  endOfWeek,
  getLocalTimeZone,
  getWeeksInMonth,
  isSameDay,
  isSameMonth,
  isToday,
  parseDate,
  startOfMonth,
  startOfWeek,
  toCalendarDate,
  today,
  type DateValue
} from '@internationalized/date'
import { dataAttrs } from '../../kernel/dom.ts'

export {
  CalendarDate,
  endOfMonth,
  endOfWeek,
  getLocalTimeZone,
  getWeeksInMonth,
  isSameDay,
  isSameMonth,
  isToday,
  parseDate,
  startOfMonth,
  startOfWeek,
  toCalendarDate,
  today,
  type DateValue
}

export type CalendarFirstDayOfWeek = 'sun' | 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat'

export function normalizeCalendarDate(value: DateValue | null | undefined): CalendarDate | null {
  if (!value) return null
  return toCalendarDate(value)
}

export function getCalendarWeekdayNames(
  locale: string,
  timeZone: string = getLocalTimeZone(),
  firstDayOfWeek?: CalendarFirstDayOfWeek
): string[] {
  const reference = startOfWeek(new CalendarDate(2024, 1, 7), locale, firstDayOfWeek)
  const formatter = new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone })
  const days: string[] = []
  for (let i = 0; i < 7; i++) {
    days.push(formatter.format(reference.add({ days: i }).toDate(timeZone)))
  }
  return days
}

export function getCalendarMonthMatrix(
  visibleMonth: CalendarDate,
  locale: string,
  firstDayOfWeek?: CalendarFirstDayOfWeek
): CalendarDate[][] {
  const monthStart = startOfMonth(visibleMonth)
  const gridStart = startOfWeek(monthStart, locale, firstDayOfWeek)
  const weekCount = getWeeksInMonth(visibleMonth, locale, firstDayOfWeek)
  const weeks: CalendarDate[][] = []

  for (let w = 0; w < weekCount; w++) {
    const week: CalendarDate[] = []
    for (let d = 0; d < 7; d++) {
      week.push(gridStart.add({ days: w * 7 + d }))
    }
    weeks.push(week)
  }

  return weeks
}

export function formatCalendarHeading(
  visibleMonth: CalendarDate,
  locale: string,
  timeZone: string = getLocalTimeZone()
): string {
  const formatter = new Intl.DateTimeFormat(locale, {
    month: 'long',
    year: 'numeric',
    timeZone
  })
  return formatter.format(visibleMonth.toDate(timeZone))
}

export function formatCalendarCellLabel(
  date: CalendarDate,
  locale: string,
  timeZone: string = getLocalTimeZone()
): string {
  const formatter = new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone
  })
  return formatter.format(date.toDate(timeZone))
}

export function isDateOutOfBounds(
  date: CalendarDate,
  minValue?: DateValue | null,
  maxValue?: DateValue | null
): boolean {
  if (minValue && date.compare(toCalendarDate(minValue)) < 0) {
    return true
  }
  if (maxValue && date.compare(toCalendarDate(maxValue)) > 0) {
    return true
  }
  return false
}

export function clampCalendarDate(
  date: CalendarDate,
  minValue?: DateValue | null,
  maxValue?: DateValue | null
): CalendarDate {
  if (minValue) {
    const min = toCalendarDate(minValue)
    if (date.compare(min) < 0) return min
  }
  if (maxValue) {
    const max = toCalendarDate(maxValue)
    if (date.compare(max) > 0) return max
  }
  return date
}

export function resolveCalendarKeyDate(options: {
  focusedDate: CalendarDate
  key: string
  shiftKey?: boolean
  locale: string
  dir?: 'ltr' | 'rtl'
  firstDayOfWeek?: CalendarFirstDayOfWeek
  minValue?: DateValue | null
  maxValue?: DateValue | null
}): CalendarDate | null {
  const { focusedDate, key, shiftKey = false, locale, dir = 'ltr', firstDayOfWeek, minValue, maxValue } = options
  const horizontalSign = dir === 'rtl' ? -1 : 1
  let next: CalendarDate

  switch (key) {
    case 'ArrowRight':
      next = focusedDate.add({ days: horizontalSign })
      break
    case 'ArrowLeft':
      next = focusedDate.add({ days: -horizontalSign })
      break
    case 'ArrowDown':
      next = focusedDate.add({ weeks: 1 })
      break
    case 'ArrowUp':
      next = focusedDate.subtract({ weeks: 1 })
      break
    case 'Home':
      next = startOfWeek(focusedDate, locale, firstDayOfWeek)
      break
    case 'End':
      next = endOfWeek(focusedDate, locale, firstDayOfWeek)
      break
    case 'PageUp':
      next = shiftKey ? focusedDate.subtract({ years: 1 }) : focusedDate.subtract({ months: 1 })
      break
    case 'PageDown':
      next = shiftKey ? focusedDate.add({ years: 1 }) : focusedDate.add({ months: 1 })
      break
    default:
      return null
  }

  return clampCalendarDate(next, minValue, maxValue)
}

export function getCalendarGridProps(options: {
  ariaLabelledBy?: string
  ariaLabel?: string
  disabled?: boolean
}) {
  return {
    role: 'grid' as const,
    'aria-labelledby': options.ariaLabelledBy,
    'aria-label': options.ariaLabel,
    'aria-disabled': options.disabled ? ('true' as const) : undefined
  }
}

export function getCalendarCellProps(options: {
  date: CalendarDate
  visibleMonth: CalendarDate
  selected: boolean
  focused: boolean
  today: boolean
  disabled?: boolean
  unavailable?: boolean
  invalid?: boolean
  ariaLabel: string
}) {
  const outsideMonth = !isSameMonth(options.date, options.visibleMonth)
  const isDisabled = Boolean(options.disabled || outsideMonth)

  return {
    role: 'button' as const,
    tabIndex: isDisabled ? -1 : (options.focused ? 0 : -1),
    'aria-label': options.ariaLabel,
    'aria-selected': options.selected ? ('true' as const) : undefined,
    'aria-disabled': isDisabled || options.unavailable ? ('true' as const) : undefined,
    'aria-invalid': options.invalid ? ('true' as const) : undefined,
    ...dataAttrs({
      today: options.today ? true : undefined,
      'outside-month': outsideMonth ? true : undefined,
      unavailable: options.unavailable ? true : undefined,
      invalid: options.invalid ? true : undefined
    })
  }
}

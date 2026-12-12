import {
  CalendarDate,
  getLocalTimeZone,
  toCalendarDate,
  today,
  type DateValue
} from '@internationalized/date'
import { dataAttrs } from '../../kernel/dom.ts'

export type DateSegmentType = 'year' | 'month' | 'day' | 'literal'

export interface DateSegmentModel {
  type: DateSegmentType
  text: string
  value?: number
  minValue?: number
  maxValue?: number
  placeholder: string
  isPlaceholder: boolean
  isEditable: boolean
}

export interface DateSegmentDraft {
  year?: number
  month?: number
  day?: number
}

function daysInMonth(year: number, month: number): number {
  const probe = new CalendarDate(year, month, 1)
  return probe.calendar.getDaysInMonth(probe)
}

function padNumber(value: number, length: number): string {
  return String(value).padStart(length, '0')
}

export function dateValueToDraft(value: DateValue | null | undefined): DateSegmentDraft {
  if (!value) return {}
  const cal = toCalendarDate(value)
  return { year: cal.year, month: cal.month, day: cal.day }
}

export function draftToCalendarDate(draft: DateSegmentDraft): CalendarDate | null {
  if (draft.year == null || draft.month == null || draft.day == null) {
    return null
  }
  const safeMonth = Math.min(12, Math.max(1, draft.month))
  const safeYear = Math.min(9999, Math.max(1, draft.year))
  const maxDay = daysInMonth(safeYear, safeMonth)
  const safeDay = Math.min(maxDay, Math.max(1, draft.day))
  return new CalendarDate(safeYear, safeMonth, safeDay)
}

export function buildDateSegments(options: {
  value?: DateValue | null
  draft?: DateSegmentDraft
  locale: string
}): DateSegmentModel[] {
  const activeDraft = options.value ? dateValueToDraft(options.value) : (options.draft ?? {})
  const sampleDate = new Date(Date.UTC(2024, 10, 25))
  const formatter = new Intl.DateTimeFormat(options.locale, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'UTC'
  })

  const parts = formatter.formatToParts(sampleDate)
  const refYear = activeDraft.year ?? 2024
  const refMonth = activeDraft.month ?? 1
  const maxDay = daysInMonth(refYear, refMonth)

  const segments: DateSegmentModel[] = []
  for (const part of parts) {
    if (part.type === 'year') {
      const hasVal = activeDraft.year !== undefined
      segments.push({
        type: 'year',
        text: hasVal ? padNumber(activeDraft.year!, 4) : 'yyyy',
        value: activeDraft.year,
        minValue: 1,
        maxValue: 9999,
        placeholder: 'yyyy',
        isPlaceholder: !hasVal,
        isEditable: true
      })
    } else if (part.type === 'month') {
      const hasVal = activeDraft.month !== undefined
      segments.push({
        type: 'month',
        text: hasVal ? padNumber(activeDraft.month!, 2) : 'mm',
        value: activeDraft.month,
        minValue: 1,
        maxValue: 12,
        placeholder: 'mm',
        isPlaceholder: !hasVal,
        isEditable: true
      })
    } else if (part.type === 'day') {
      const hasVal = activeDraft.day !== undefined
      segments.push({
        type: 'day',
        text: hasVal ? padNumber(activeDraft.day!, 2) : 'dd',
        value: activeDraft.day,
        minValue: 1,
        maxValue: maxDay,
        placeholder: 'dd',
        isPlaceholder: !hasVal,
        isEditable: true
      })
    } else if (part.type === 'literal') {
      segments.push({
        type: 'literal',
        text: part.value,
        placeholder: part.value,
        isPlaceholder: false,
        isEditable: false
      })
    }
  }

  return segments
}

export function stepDateSegment(options: {
  type: Exclude<DateSegmentType, 'literal'>
  draft: DateSegmentDraft
  delta: number
  fallbackDate?: CalendarDate
}): { nextDraft: DateSegmentDraft; nextValue: CalendarDate | null } {
  const base = options.fallbackDate ?? today(getLocalTimeZone())
  const nextDraft: DateSegmentDraft = { ...options.draft }

  if (options.type === 'year') {
    const current = nextDraft.year ?? base.year
    nextDraft.year = nextDraft.year === undefined
      ? base.year
      : Math.min(9999, Math.max(1, current + options.delta))
  } else if (options.type === 'month') {
    if (nextDraft.month === undefined) {
      nextDraft.month = base.month
    } else {
      const raw = nextDraft.month + options.delta
      nextDraft.month = raw > 12 ? 1 : raw < 1 ? 12 : raw
    }
  } else {
    const y = nextDraft.year ?? base.year
    const m = nextDraft.month ?? base.month
    const maxDay = daysInMonth(y, m)
    if (nextDraft.day === undefined) {
      nextDraft.day = Math.min(base.day, maxDay)
    } else {
      const raw = nextDraft.day + options.delta
      nextDraft.day = raw > maxDay ? 1 : raw < 1 ? maxDay : raw
    }
  }

  if (nextDraft.day !== undefined) {
    const maxDay = daysInMonth(nextDraft.year ?? base.year, nextDraft.month ?? base.month)
    if (nextDraft.day > maxDay) {
      nextDraft.day = maxDay
    }
  }

  return {
    nextDraft,
    nextValue: draftToCalendarDate(nextDraft)
  }
}

export function applyDateSegmentDigit(options: {
  type: Exclude<DateSegmentType, 'literal'>
  draft: DateSegmentDraft
  digit: string
  entered: string
}): { nextDraft: DateSegmentDraft; nextValue: CalendarDate | null; nextEntered: string; advance: boolean } {
  const maxDigits = options.type === 'year' ? 4 : 2
  const maxVal = options.type === 'year'
    ? 9999
    : options.type === 'month'
      ? 12
      : daysInMonth(options.draft.year ?? 2024, options.draft.month ?? 1)

  let candidate = options.entered + options.digit
  if (candidate.length > maxDigits) {
    candidate = options.digit
  }

  let parsed = Number.parseInt(candidate, 10)
  if (Number.isNaN(parsed)) {
    return {
      nextDraft: options.draft,
      nextValue: draftToCalendarDate(options.draft),
      nextEntered: '',
      advance: false
    }
  }

  if (parsed > maxVal) {
    candidate = options.digit
    parsed = Number.parseInt(candidate, 10)
  }

  const nextDraft: DateSegmentDraft = { ...options.draft }
  if (parsed > 0) {
    nextDraft[options.type] = parsed
  }

  const shouldAdvance = candidate.length >= maxDigits || (options.type !== 'year' && parsed * 10 > maxVal)

  return {
    nextDraft,
    nextValue: draftToCalendarDate(nextDraft),
    nextEntered: shouldAdvance ? '' : candidate,
    advance: shouldAdvance
  }
}

export function clearDateSegment(options: {
  type: Exclude<DateSegmentType, 'literal'>
  draft: DateSegmentDraft
}): { nextDraft: DateSegmentDraft; nextValue: CalendarDate | null } {
  const nextDraft: DateSegmentDraft = { ...options.draft }
  delete nextDraft[options.type]
  return {
    nextDraft,
    nextValue: draftToCalendarDate(nextDraft)
  }
}

export function getDateSegmentProps(options: {
  segment: DateSegmentModel
  disabled?: boolean
  readOnly?: boolean
  invalid?: boolean
}) {
  const { segment, disabled, readOnly, invalid } = options
  if (!segment.isEditable) {
    return {
      'aria-hidden': 'true' as const,
      ...dataAttrs({ type: segment.type })
    }
  }

  return {
    role: 'spinbutton' as const,
    tabIndex: disabled ? -1 : 0,
    'aria-label': segment.type,
    'aria-valuenow': segment.value,
    'aria-valuemin': segment.minValue,
    'aria-valuemax': segment.maxValue,
    'aria-valuetext': segment.isPlaceholder ? 'Empty' : segment.text,
    'aria-disabled': disabled ? ('true' as const) : undefined,
    'aria-readonly': readOnly ? ('true' as const) : undefined,
    'aria-invalid': invalid ? ('true' as const) : undefined,
    inputMode: 'numeric' as const,
    ...dataAttrs({
      type: segment.type,
      placeholder: segment.isPlaceholder ? true : undefined,
      invalid: invalid ? true : undefined
    })
  }
}

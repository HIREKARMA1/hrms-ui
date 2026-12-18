import { CALENDAR_VIEW_TIMEZONE } from '../constants/calendarViewTimezone'

function toEpochMs(value: unknown): number | undefined {
  if (value instanceof Date) {
    const ms = value.getTime()
    return Number.isNaN(ms) ? undefined : ms
  }
  if (typeof value === 'string' && value.trim()) {
    const ms = Date.parse(value)
    return Number.isNaN(ms) ? undefined : ms
  }
  return undefined
}

/** Calendar date (YYYY-MM-DD) in the office calendar timezone. */
export function isoToCalendarDateKey(value: unknown): string {
  const ms = toEpochMs(value)
  if (ms === undefined) return ''
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: CALENDAR_VIEW_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(ms))
}

/** Wall-clock time (HH:mm) in the office calendar timezone. */
export function isoToCalendarTimeHm(value: unknown): string | undefined {
  const ms = toEpochMs(value)
  if (ms === undefined) return undefined
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: CALENDAR_VIEW_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(new Date(ms))
  const hour = parts.find((part) => part.type === 'hour')?.value
  const minute = parts.find((part) => part.type === 'minute')?.value
  if (!hour || !minute) return undefined
  return `${hour.padStart(2, '0')}:${minute.padStart(2, '0')}`
}
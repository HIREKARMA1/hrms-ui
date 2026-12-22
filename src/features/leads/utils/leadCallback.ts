import { toDateInputValue } from './leadActivityDates'

export const FUTURE_HIRING_CODE = 'FUTURE_HIRING'

export const CALLBACK_DATE_REQUIRED = 'Pick the date to call back.'

/** Today as YYYY-MM-DD (earliest allowed callback date). */
export function todayInputValue(now = new Date()): string {
  return toDateInputValue(now)
}

/** Due when the callback date is today or earlier. */
export function isCallbackDue(callbackDate: string | null | undefined, now = new Date()): boolean {
  return Boolean(callbackDate && callbackDate <= toDateInputValue(now))
}

/** "05 Jan 2027" for a YYYY-MM-DD date. */
export function formatCallbackDate(callbackDate: string): string {
  const [y, m, d] = callbackDate.split('-').map(Number)
  if (!y || !m || !d) return callbackDate
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

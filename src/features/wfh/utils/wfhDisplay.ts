import type { WfhRequest, WfhRequestStatus } from '../types/wfh.types'

/** `2026-12-10` -> `Thu, 10 Dec 2026` (date-only, no time-zone shift). */
export function formatWfhDate(date: string): string {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number]
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function formatWfhRange(request: Pick<WfhRequest, 'startDate' | 'endDate'>): string {
  return request.startDate === request.endDate
    ? formatWfhDate(request.startDate)
    : `${formatWfhDate(request.startDate)} – ${formatWfhDate(request.endDate)}`
}

/** Inclusive calendar days between two YYYY-MM-DD dates. */
export function wfhDayCount(startDate: string, endDate: string): number {
  if (!startDate || !endDate || endDate < startDate) return 0
  return Math.round((Date.parse(endDate) - Date.parse(startDate)) / 86_400_000) + 1
}

/** `2026-12-10T10:05:12+05:30` -> `10:05 AM` (wall clock from the ISO string). */
export function formatPunchClock(iso: string | null | undefined): string {
  if (!iso) return '—'
  const h = Number(iso.slice(11, 13))
  const m = iso.slice(14, 16)
  return `${h % 12 || 12}:${m} ${h < 12 ? 'AM' : 'PM'}`
}

/** `14:05` -> `2:05 PM`. */
export function formatClockText(clock: string | null): string {
  if (!clock) return '—'
  const [h, m] = clock.split(':').map(Number) as [number, number]
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`
}

export function wfhStatusBadgeClass(status: WfhRequestStatus): string {
  if (status === 'APPROVED') return 'bg-emerald-50 text-emerald-700'
  if (status === 'REJECTED') return 'bg-rose-50 text-rose-700'
  if (status === 'CANCELLED') return 'bg-slate-100 text-slate-600'
  return 'bg-amber-50 text-amber-800'
}

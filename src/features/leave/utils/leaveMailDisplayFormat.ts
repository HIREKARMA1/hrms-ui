/**
 * Display formatting aligned with hrms-server leave-request.mail-message (inbox parity).
 */

import type { HalfDayPortion } from '../types/leaveRequest'

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const

export function formatLeaveMailDateOnly(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim())
  if (!match) return isoDate
  const year = match[1]
  const month = Number(match[2])
  const day = String(Number(match[3]))
  const label = MONTHS[month - 1]
  return label ? `${day} ${label} ${year}` : isoDate
}

export function formatLeaveMailDateRange(startDate: string, endDate: string): string {
  if (!startDate) return '—'
  if (!endDate || startDate === endDate) return formatLeaveMailDateOnly(startDate)
  return `${formatLeaveMailDateOnly(startDate)} – ${formatLeaveMailDateOnly(endDate)}`
}

export function formatLeaveMailDayPortion(portion: HalfDayPortion): string {
  switch (portion) {
    case 'first_half':
      return 'Half day (1st half)'
    case 'second_half':
      return 'Half day (2nd half)'
    default:
      return 'Full day'
  }
}
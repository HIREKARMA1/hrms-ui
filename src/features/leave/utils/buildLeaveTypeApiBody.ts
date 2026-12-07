/**
 * POST/PATCH /leave-types bodies aligned with the live schemas
 * (optional description; maxAllowedDays may be fractional for paid/LOP split).
 */

import type { CreateLeaveTypeBody, UpdateLeaveTypeBody } from '../api/leaveApi.types'

export type MaxDaysParse = number | null | 'invalid'

export function parseLeaveTypeMaxDays(raw: string): MaxDaysParse {
  const trimmed = raw.trim()
  if (!trimmed) return null
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return 'invalid'
  const n = Number(trimmed)
  if (!Number.isFinite(n) || n < 0.5 || n > 365) return 'invalid'
  return Math.round(n * 100) / 100
}

export function maxDaysFieldError(parsed: MaxDaysParse): string | null {
  if (parsed === 'invalid') {
    return 'Enter a valid number of days (e.g. 1 or 1.5), at least 0.5, or leave empty.'
  }
  return null
}

type FormSlice = {
  code: string
  name: string
  description: string
  isPaid: boolean
  isActive: boolean
  maxAllowedDays: string
}

export function buildLeaveTypeCreateBody(form: FormSlice): CreateLeaveTypeBody | null {
  const code = form.code.trim().toUpperCase()
  const name = form.name.trim()
  if (!code || !name) return null
  const maxAllowedDays = parseLeaveTypeMaxDays(form.maxAllowedDays)
  if (maxAllowedDays === 'invalid') return null

  const body: CreateLeaveTypeBody = {
    code,
    name,
    isPaid: form.isPaid,
    isActive: form.isActive,
  }
  const description = form.description.trim()
  if (description) body.description = description
  if (maxAllowedDays !== null) body.maxAllowedDays = maxAllowedDays
  return body
}

export function buildLeaveTypeUpdateBody(form: FormSlice): UpdateLeaveTypeBody | null {
  const name = form.name.trim()
  if (!name) return null
  const maxAllowedDays = parseLeaveTypeMaxDays(form.maxAllowedDays)
  if (maxAllowedDays === 'invalid') return null

  const body: UpdateLeaveTypeBody = {
    name,
    isPaid: form.isPaid,
    isActive: form.isActive,
  }
  const description = form.description.trim()
  if (description) body.description = description
  if (maxAllowedDays !== null) body.maxAllowedDays = maxAllowedDays
  else body.maxAllowedDays = null
  return body
}

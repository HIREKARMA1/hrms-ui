import type {
  AttendanceRegularizationRequestListResult,
  AttendanceRegularizationRequestMutationResult,
  AttendanceRegularizationRequestRecord,
  AttendanceRegularizationListResult,
  AttendanceRegularizationMutationResult,
  AttendanceRegularizationRecord,
} from '../types/api/attendanceRegularization.types'
import {
  coerceNumber,
  coerceOptionalString,
  pickItemsArray,
  unwrapRecord,
} from '@/features/biometric/utils/biometricApiCoerce'

function mapRegularization(raw: unknown): AttendanceRegularizationRecord | null {
  const o = unwrapRecord(raw)
  const id = coerceOptionalString(o.id)
  if (!id) return null
  const datesRaw = Array.isArray(o.dates)
    ? o.dates
    : Array.isArray(o.attendanceDates)
      ? o.attendanceDates
      : coerceOptionalString(o.date)
        ? [coerceOptionalString(o.date)!]
        : []
  const employee = unwrapRecord(o.employee)
  const firstName = coerceOptionalString(o.firstName ?? employee.firstName)
  const lastName = coerceOptionalString(o.lastName ?? employee.lastName)
  const composedName = [firstName, lastName].filter(Boolean).join(' ').trim()
  const employeeName =
    coerceOptionalString(
      o.employeeName ?? employee.employeeName ?? employee.name ?? (composedName || undefined),
    ) ?? undefined

  return {
    id,
    employeeId: coerceOptionalString(o.employeeId ?? employee.id ?? employee.employeeId),
    employeeCode: coerceOptionalString(
      o.employeeCode ?? employee.employeeCode ?? employee.code,
    ),
    employeeName,
    type: coerceOptionalString(o.type) as AttendanceRegularizationRecord['type'],
    dates: datesRaw.map(String),
    reason: coerceOptionalString(o.reason),
    createdAt: coerceOptionalString(o.createdAt ?? o.created_at),
    revokedAt: coerceOptionalString(o.revokedAt ?? o.revoked_at) ?? null,
    createdBy: coerceOptionalString(o.createdBy ?? o.createdByUserId),
  }
}

export function normalizeAttendanceRegularizationList(raw: unknown): AttendanceRegularizationListResult {
  const root = unwrapRecord(raw)
  const items = pickItemsArray(root.items ?? root.data ?? root.results ?? raw)
    .map(mapRegularization)
    .filter((item): item is AttendanceRegularizationRecord => item !== null)
  return {
    items,
    page: coerceNumber(root.page) ?? 1,
    limit: coerceNumber(root.limit) ?? items.length,
    total: coerceNumber(root.total ?? root.totalCount),
  }
}

export function normalizeAttendanceRegularizationMutation(
  raw: unknown,
): AttendanceRegularizationMutationResult {
  const root = unwrapRecord(raw)
  const items = pickItemsArray(root.items ?? root.created ?? root.regularizations ?? root)
    .map(mapRegularization)
    .filter((item): item is AttendanceRegularizationRecord => item !== null)
  const single = mapRegularization(root)
  return { items: items.length ? items : single ? [single] : [] }
}

function mapRequest(raw: unknown): AttendanceRegularizationRequestRecord | null {
  const o = unwrapRecord(raw)
  const id = coerceOptionalString(o.id)
  const employee = unwrapRecord(o.employee)
  const requestedBy = unwrapRecord(o.requestedBy)
  const reviewedBy = unwrapRecord(o.reviewedBy)
  const employeeName =
    coerceOptionalString(o.employeeName) ??
    [coerceOptionalString(employee.firstName), coerceOptionalString(employee.lastName)]
      .filter(Boolean)
      .join(' ')
      .trim()
  if (!id) return null
  return {
    id,
    employeeId: coerceOptionalString(o.employeeId ?? employee.id) ?? '',
    employeeCode: coerceOptionalString(o.employeeCode ?? employee.employeeCode) ?? '',
    employeeName,
    date: coerceOptionalString(o.date) ?? '',
    type: coerceOptionalString(o.type) ?? '',
    reason: coerceOptionalString(o.reason) ?? '',
    minutesAtRequest: coerceNumber(o.minutesAtRequest) ?? 0,
    status: (coerceOptionalString(o.status) ?? 'PENDING') as AttendanceRegularizationRequestRecord['status'],
    requestedBy: {
      id: coerceOptionalString(requestedBy.id) ?? '',
      name: coerceOptionalString(requestedBy.name) ?? '',
    },
    requestedAt: coerceOptionalString(o.requestedAt ?? o.createdAt) ?? '',
    reviewedBy: o.reviewedBy
      ? {
          id: coerceOptionalString(reviewedBy.id) ?? '',
          name: coerceOptionalString(reviewedBy.name) ?? '',
        }
      : null,
    reviewedAt: coerceOptionalString(o.reviewedAt) ?? null,
    reviewReason: coerceOptionalString(o.reviewReason) ?? null,
  }
}

export function normalizeAttendanceRegularizationRequestList(
  raw: unknown,
): AttendanceRegularizationRequestListResult {
  const root = unwrapRecord(raw)
  const pagination = unwrapRecord(root.pagination)
  const items = pickItemsArray(root.items ?? root.requests ?? raw)
    .map(mapRequest)
    .filter((item): item is AttendanceRegularizationRequestRecord => item !== null)
  return {
    items,
    page: coerceNumber(pagination.page ?? root.page) ?? 1,
    limit: coerceNumber(pagination.limit ?? root.limit) ?? items.length,
    total: coerceNumber(pagination.total ?? root.total),
  }
}

export function normalizeAttendanceRegularizationRequestMutation(
  raw: unknown,
): AttendanceRegularizationRequestMutationResult {
  if (Array.isArray(raw)) {
    return {
      items: raw.map(mapRequest).filter((item): item is AttendanceRegularizationRequestRecord => item !== null),
    }
  }
  const root = unwrapRecord(raw)
  const item = mapRequest(root.data ?? raw)
  return { items: item ? [item] : [] }
}

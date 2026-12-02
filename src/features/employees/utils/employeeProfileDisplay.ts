import type { AuthUser } from '@/features/auth/types/auth.types'

import type { EmployeeProfile } from '../types/employeeProfile.types'
import type { EmployeeRecord } from '../api/employeeMappers'

/** Swagger GET /users/{id} requires `users:read` on the signed-in principal. */
export function canFetchUserProfileFromApi(authUser: AuthUser | null | undefined): boolean {
  return Boolean(authUser?.permissions?.includes('users:read'))
}

/** Swagger GET /employees/{id} requires `employees:read` (read-only fallback for own profile). */
export function canFetchLinkedEmployeeFromApi(authUser: AuthUser | null | undefined): boolean {
  return Boolean(
    authUser?.permissions?.includes('employees:read') && authUser.employeeId?.trim(),
  )
}

/** True when GET /employees/me mapped to a plausible employee row (not a thin/wrong shape). */
export function hasFullEmployeeSelfServiceRecord(record: EmployeeRecord | undefined): boolean {
  if (!record?.server?.id?.trim()) return false
  return Boolean(record.profile.employeeCode?.trim())
}

export function profileInitials(profile: Pick<EmployeeProfile, 'firstName' | 'lastName'>): string {
  const first = profile.firstName?.trim()?.[0] ?? ''
  const last = profile.lastName?.trim()?.[0] ?? ''
  return `${first}${last}`.toUpperCase()
}

export function profileDisplayName(profile: Pick<EmployeeProfile, 'firstName' | 'lastName'>): string {
  const parts = [profile.firstName, profile.lastName]
    .map((part) => (typeof part === 'string' ? part.trim() : ''))
    .filter(Boolean)
  return parts.join(' ') || 'My profile'
}
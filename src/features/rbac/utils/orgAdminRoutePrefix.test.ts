import { describe, expect, it } from 'vitest'

import type { AuthUser } from '@/features/auth/types/auth.types'

import { orgAdminRoutePrefix } from './orgAdminRoutePrefix'

function user(roles: string[]): AuthUser {
  return {
    id: 'u1',
    email: 'a@b.com',
    role: roles[0] ?? 'EMPLOYEE',
    roles,
    permissions: [],
    isActive: true,
  }
}

describe('orgAdminRoutePrefix', () => {
  it('prefers superadmin over hr admin', () => {
    expect(orgAdminRoutePrefix(user(['SUPER_ADMIN', 'HR_ADMIN']))).toBe('superadmin')
  })

  it('maps hr admin and manager', () => {
    expect(orgAdminRoutePrefix(user(['HR_ADMIN']))).toBe('hradmin')
    expect(orgAdminRoutePrefix(user(['MANAGER']))).toBe('manager')
  })

  it('returns null for employee-only', () => {
    expect(orgAdminRoutePrefix(user(['EMPLOYEE']))).toBe(null)
  })
})
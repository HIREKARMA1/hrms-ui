import { describe, expect, it } from 'vitest'

import type { BackendLeavePolicyDefault } from '../api/leaveApi.types'
import { mapLeaveType } from '../api/leaveMappers'
import { mergeActiveLeaveTypesWithDefaults } from './mergeLeaveTypesWithEntitlementDefaults'

const activeCl = mapLeaveType({
  id: 'lt-cl',
  code: 'CL',
  name: 'Casual Leave',
  description: null,
  isPaid: true,
  isActive: true,
  requiresApproval: true,
  maxAllowedDays: 12,
  requestCount: 0,
  balanceCount: 0,
})!

const inactive = mapLeaveType({
  id: 'lt-old',
  code: 'OLD',
  name: 'Old',
  description: null,
  isPaid: true,
  isActive: false,
  requiresApproval: true,
  maxAllowedDays: null,
  requestCount: 1,
  balanceCount: 1,
})!

const defaultCl: BackendLeavePolicyDefault = {
  id: 'd1',
  leaveTypeId: 'lt-cl',
  leaveTypeCode: 'CL',
  leaveTypeName: 'Casual Leave',
  annualEntitlement: 12,
  monthlyAccrualAmount: 1,
  grantMode: 'MONTHLY_ACCRUAL',
  isActive: true,
}

describe('mergeActiveLeaveTypesWithDefaults', () => {
  it('joins defaults and omits inactive types', () => {
    const rows = mergeActiveLeaveTypesWithDefaults([inactive, activeCl!], [defaultCl])
    expect(rows).toHaveLength(1)
    expect(rows[0]?.type.code).toBe('CL')
    expect(rows[0]?.default?.id).toBe('d1')
  })

  it('returns null default when server has no row for the type', () => {
    const rows = mergeActiveLeaveTypesWithDefaults([activeCl!], [])
    expect(rows[0]?.default).toBeNull()
  })
})
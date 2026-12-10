import { describe, expect, it } from 'vitest'

import type { AssignedLeavePolicyTableRow } from '../types/api/employeeLeavePolicyList.types'
import { buildDeactivateEmployeeLeavePolicyBody } from './buildDeactivateEmployeeLeavePolicyBody'

const baseRow: AssignedLeavePolicyTableRow = {
  id: 'pol-1',
  leaveTypeId: 'lt-cl',
  year: 2026,
  leaveTypeCode: 'CL',
  leaveTypeName: 'Casual Leave',
  grantMode: 'Monthly Accrual',
  grantModeRaw: 'MONTHLY_ACCRUAL',
  annualEntitlement: 12,
  monthlyAccrualAmount: 1,
  effectiveFrom: '2026-01-01',
  effectiveTo: null,
  entitlementDetail: '1 day(s) / month',
  effectiveRange: 'From 2026-01-01',
  useCompanyDefaults: false,
  active: true,
}

describe('buildDeactivateEmployeeLeavePolicyBody', () => {
  it('builds isActive false with explicit entitlements', () => {
    const result = buildDeactivateEmployeeLeavePolicyBody('emp-1', baseRow)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.body).toMatchObject({
      employeeId: 'emp-1',
      leaveTypeId: 'lt-cl',
      year: 2026,
      isActive: false,
      grantMode: 'MONTHLY_ACCRUAL',
      annualEntitlement: 12,
      monthlyAccrualAmount: 1,
      effectiveFrom: '2026-01-01',
    })
  })

  it('uses company defaults flag when row was created from defaults', () => {
    const result = buildDeactivateEmployeeLeavePolicyBody('emp-1', {
      ...baseRow,
      useCompanyDefaults: true,
      grantModeRaw: undefined,
    })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.body.useCompanyDefaults).toBe(true)
    expect(result.body.isActive).toBe(false)
  })

  it('fails when leave type id is missing', () => {
    const result = buildDeactivateEmployeeLeavePolicyBody('emp-1', {
      ...baseRow,
      leaveTypeId: undefined,
    })
    expect(result.ok).toBe(false)
  })
})
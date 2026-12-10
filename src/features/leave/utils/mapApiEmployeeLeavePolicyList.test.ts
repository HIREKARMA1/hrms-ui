import { describe, expect, it } from 'vitest'

import { mapApiEmployeeLeavePolicyItemToRow } from './mapApiEmployeeLeavePolicyList'

describe('mapApiEmployeeLeavePolicyItemToRow', () => {
  it('maps ids and grant mode for remove actions', () => {
    const row = mapApiEmployeeLeavePolicyItemToRow(
      {
        id: 'policy-1',
        employeeId: 'emp-1',
        leaveTypeId: 'lt-sick',
        year: 2026,
        grantMode: 'MONTHLY_ACCRUAL',
        annualEntitlement: 12,
        monthlyAccrualAmount: 1.5,
        effectiveFrom: '2026-08-14',
        isActive: true,
        leaveType: { code: 'EARNED', name: 'Paid Leave' },
      },
      0,
    )
    expect(row.leaveTypeId).toBe('lt-sick')
    expect(row.year).toBe(2026)
    expect(row.grantModeRaw).toBe('MONTHLY_ACCRUAL')
    expect(row.effectiveFrom).toBe('2026-08-14')
    expect(row.active).toBe(true)
  })
})
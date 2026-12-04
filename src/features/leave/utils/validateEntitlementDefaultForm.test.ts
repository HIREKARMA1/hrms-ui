import { describe, expect, it } from 'vitest'

import { emptyEntitlementFormForLeaveType, validateEntitlementDefaultForm } from './validateEntitlementDefaultForm'

describe('validateEntitlementDefaultForm', () => {
  it('accepts valid monthly accrual defaults', () => {
    expect(
      validateEntitlementDefaultForm({
        grantMode: 'MONTHLY_ACCRUAL',
        annualEntitlement: '14',
        monthlyAccrualAmount: '1.5',
        isActive: true,
      }).ok,
    ).toBe(true)
  })

  it('suggests 0/0 annual grant for unpaid types without a server default', () => {
    expect(emptyEntitlementFormForLeaveType({ isPaid: false }).grantMode).toBe('ANNUAL_GRANT')
    expect(emptyEntitlementFormForLeaveType({ isPaid: true }).monthlyAccrualAmount).toBe('1')
  })

  it('rejects monthly mode with zero accrual', () => {
    const result = validateEntitlementDefaultForm({
      grantMode: 'MONTHLY_ACCRUAL',
      annualEntitlement: '0',
      monthlyAccrualAmount: '0',
      isActive: true,
    })
    expect(result.ok).toBe(false)
  })
})
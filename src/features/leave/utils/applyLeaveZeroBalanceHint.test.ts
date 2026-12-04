import { describe, expect, it } from 'vitest'

import type { LeaveTypePolicy } from '../types/leaveSettings'

import { showZeroPaidBalanceHint } from './applyLeaveZeroBalanceHint'

const paidPolicy = { paid: true } as LeaveTypePolicy

describe('showZeroPaidBalanceHint', () => {
  it('shows for paid type with zero available', () => {
    expect(showZeroPaidBalanceHint(paidPolicy, 'CL', 0)).toBe(true)
  })

  it('hides when balance is positive or unpaid', () => {
    expect(showZeroPaidBalanceHint(paidPolicy, 'CL', 5)).toBe(false)
    expect(showZeroPaidBalanceHint({ paid: false } as LeaveTypePolicy, 'LOP', 0)).toBe(false)
    expect(showZeroPaidBalanceHint(paidPolicy, 'LWP', 0)).toBe(false)
  })
})
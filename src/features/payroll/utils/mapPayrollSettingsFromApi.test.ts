import { describe, expect, it } from 'vitest'

import { mapPayrollSettingsFromApi } from './mapPayrollSettingsFromApi'

describe('mapPayrollSettingsFromApi', () => {
  it('returns null for empty payload', () => {
    expect(mapPayrollSettingsFromApi(null)).toBeNull()
    expect(mapPayrollSettingsFromApi({ foo: 1 })).toBeNull()
  })

  it('maps pf and pay cycle when present', () => {
    const mapped = mapPayrollSettingsFromApi({
      pfEnabled: true,
      pfEmployeeRate: 12,
      payDayOfMonth: 5,
      lossOfPayBasis: 'fixed_30',
    })
    expect(mapped?.pfEnabled).toBe(true)
    expect(mapped?.pfEmployeeRate).toBe(12)
    expect(mapped?.payDayOfMonth).toBe(5)
    expect(mapped?.lossOfPayBasis).toBe('fixed_30')
  })
})
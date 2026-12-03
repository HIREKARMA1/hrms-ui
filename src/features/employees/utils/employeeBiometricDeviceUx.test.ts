import { describe, expect, it } from 'vitest'

import { looksLikePunchUserId, punchIdWarning } from './employeeBiometricDeviceUx'

describe('employeeBiometricDeviceUx', () => {
  it('flags short numeric codes as punch-like', () => {
    expect(looksLikePunchUserId('45')).toBe(true)
    expect(looksLikePunchUserId('TW1KDW0010250461')).toBe(false)
    expect(punchIdWarning('61')).toMatch(/punch ID/i)
  })
})
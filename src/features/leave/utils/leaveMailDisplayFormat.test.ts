import { describe, expect, it } from 'vitest'

import {
  formatLeaveMailDateOnly,
  formatLeaveMailDateRange,
  formatLeaveMailDayPortion,
} from './leaveMailDisplayFormat'

describe('leaveMailDisplayFormat', () => {
  it('formats dates like server mail', () => {
    expect(formatLeaveMailDateOnly('2026-12-08')).toBe('8 Dec 2026')
    expect(formatLeaveMailDateRange('2026-12-08', '2026-12-10')).toBe(
      '8 Dec 2026 – 10 Dec 2026',
    )
  })

  it('formats half day labels', () => {
    expect(formatLeaveMailDayPortion('first_half')).toBe('Half day (1st half)')
    expect(formatLeaveMailDayPortion('full')).toBe('Full day')
  })
})
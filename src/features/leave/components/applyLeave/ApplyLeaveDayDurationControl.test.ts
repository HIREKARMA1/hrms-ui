import { describe, expect, it } from 'vitest'

import { applyLeaveDurationHint } from './ApplyLeaveDayDurationControl'

describe('applyLeaveDurationHint', () => {
  it('describes full single day as a day', () => {
    expect(applyLeaveDurationHint('full', 1, true)).toBe('Full day · a day')
  })

  it('describes half portions', () => {
    expect(applyLeaveDurationHint('first_half', 0.5, true)).toBe(
      'Half day · 1st half (0.5 day)',
    )
    expect(applyLeaveDurationHint('second_half', 0.5, true)).toBe(
      'Half day · 2nd half (0.5 day)',
    )
  })
})
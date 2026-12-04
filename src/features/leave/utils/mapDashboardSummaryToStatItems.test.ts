import { CalendarRange } from 'lucide-react'
import { describe, expect, it } from 'vitest'

import { mapDashboardSummaryCardsToStatItems } from './mapDashboardSummaryToStatItems'

describe('mapDashboardSummaryCardsToStatItems', () => {
  it('formats labels and maps tones for common dashboard keys', () => {
    const items = mapDashboardSummaryCardsToStatItems([
      { id: '1', label: 'PaidLeaveAvailable', value: '0' },
      { id: '2', label: 'Total Lop Days', value: '7' },
    ])
    expect(items[0]?.label).toBe('Paid Leave Available')
    expect(items[0]?.tone).toBe('success')
    expect(items[1]?.tone).toBe('danger')
  })

  it('uses calendar range icon for annual entitlement totals', () => {
    const items = mapDashboardSummaryCardsToStatItems([
      { id: '1', label: 'TotalAnnualLeaveEntitlement', value: '54' },
    ])
    expect(items[0]?.label).toBe('Total Annual Leave Entitlement')
    expect(items[0]?.icon).toBeDefined()
    expect(items[0]?.icon).toBe(CalendarRange)
  })
})
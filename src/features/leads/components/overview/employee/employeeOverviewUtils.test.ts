import { describe, expect, it } from 'vitest'

import { formatHour, kpiDelta, overviewCsvRows, rangeForPeriod, visibleHours } from './employeeOverviewUtils'

const now = new Date(2026, 11, 21, 15, 0)
const custom = { fromDate: '2026-11-01', toDate: '2026-11-05' }

describe('rangeForPeriod', () => {
  it('maps presets to local date ranges', () => {
    expect(rangeForPeriod('today', custom, now)).toEqual({ fromDate: '2026-12-21', toDate: '2026-12-21' })
    expect(rangeForPeriod('yesterday', custom, now)).toEqual({ fromDate: '2026-12-20', toDate: '2026-12-20' })
    expect(rangeForPeriod('last7', custom, now)).toEqual({ fromDate: '2026-12-15', toDate: '2026-12-21' })
    expect(rangeForPeriod('month', custom, now)).toEqual({ fromDate: '2026-12-01', toDate: '2026-12-21' })
    expect(rangeForPeriod('custom', custom, now)).toBe(custom)
  })
})

describe('kpiDelta', () => {
  it('treats a rise in not interested / not hiring as bad', () => {
    expect(kpiDelta('calls', 12, 8)).toEqual({ diff: 4, tone: 'up', pct: 50 })
    expect(kpiDelta('notHiring', 3, 1)).toMatchObject({ diff: 2, tone: 'down' })
    expect(kpiDelta('futureHiring', 3, 1)).toMatchObject({ diff: 2, tone: 'up' })
    expect(kpiDelta('calls', 5, 0)).toMatchObject({ tone: 'up', pct: null })
    expect(kpiDelta('calls', 4, 4).tone).toBe('flat')
  })
})

describe('chart helpers', () => {
  it('formats hours and widens the visible window for early or late calls', () => {
    expect(formatHour(0)).toBe('12 AM')
    expect(formatHour(13)).toBe('1 PM')
    const rows = Array.from({ length: 24 }, (_, hour) => ({ hour, calls: hour === 7 ? 2 : 0 }))
    expect(visibleHours(rows)[0]).toBe(7)
    expect(visibleHours(rows).at(-1)).toBe(19)
  })

  it('adds a total row to the CSV', () => {
    const day = {
      date: '2026-12-21',
      offDay: null,
      calls: 2,
      leadsCreated: 1,
      jdsReceived: 0,
      followUpsDone: 1,
      notInterested: 0,
      notHiring: 0,
      futureHiring: 0,
    }
    const rows = overviewCsvRows([day], day)
    expect(rows).toHaveLength(2)
    expect(rows[1]![0]).toBe('Total')
  })
})

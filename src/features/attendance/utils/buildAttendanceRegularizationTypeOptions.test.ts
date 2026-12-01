import { describe, expect, it } from 'vitest'

import {
  buildAttendanceRegularizationTypeOptions,
  collectIssueCodesFromAttendanceReport,
} from './buildAttendanceRegularizationTypeOptions'

describe('buildAttendanceRegularizationTypeOptions', () => {
  it('returns no options until the report has loaded', () => {
    const result = buildAttendanceRegularizationTypeOptions({
      attendanceDate: '2026-11-25',
      reportLoaded: false,
      report: {
        days: [{ date: '2026-11-25', issues: ['LATE_ARRIVAL'] }],
      },
    })
    expect(result.submittable).toEqual([])
  })

  it('lists only regularisable issue codes on the selected date', () => {
    const result = buildAttendanceRegularizationTypeOptions({
      attendanceDate: '2026-11-24',
      reportLoaded: true,
      report: {
        days: [
          {
            date: '2026-11-24',
            issues: ['MISSED_OUT_PUNCH', 'OVERTIME', 'LATE_ARRIVAL', 'HALF_DAY', 'TEA_BREAK_EXCEEDED'],
          },
        ],
      },
    })
    expect(result.submittable.map((o) => o.value)).toEqual(['HALF_DAY', 'LATE_ARRIVAL'])
  })

  it('returns empty when the day has no issues', () => {
    const result = buildAttendanceRegularizationTypeOptions({
      attendanceDate: '2026-11-26',
      reportLoaded: true,
      report: {
        days: [{ date: '2026-11-26', issues: [] }],
      },
    })
    expect(result.submittable).toEqual([])
  })

  it('filters report days by attendance date', () => {
    const codes = collectIssueCodesFromAttendanceReport(
      {
        days: [
          { date: '2026-11-19', issues: ['OVERTIME'] },
          { date: '2026-11-20', issues: ['LATE_ARRIVAL', 'TEA_BREAK_EXCEEDED'] },
        ],
      },
      '2026-11-20',
    )
    expect(codes).toEqual(['LATE_ARRIVAL'])
  })
})

import { describe, expect, it } from 'vitest'

import {
  candidateSourcesFromRaw,
  hiringTrendFromRaw,
  monthlyApplicationsFromRaw,
} from './recruitmentChartSeries'

describe('recruitmentChartSeries', () => {
  it('parses monthly applications from analytics raw.charts', () => {
    const rows = monthlyApplicationsFromRaw({
      charts: {
        applicationsByMonth: [
          { month: 'Jan', applications: 12 },
          { month: 'Feb', count: 8 },
        ],
      },
    })
    expect(rows).toEqual([
      { name: 'Jan', value: 12 },
      { name: 'Feb', value: 8 },
    ])
  })

  it('parses Swagger applicationTrend.points', () => {
    expect(
      monthlyApplicationsFromRaw({
        charts: {
          applicationTrend: {
            empty: false,
            points: [{ month: '2026-11', applications: 12 }],
          },
        },
      }),
    ).toEqual([{ name: '2026-11', value: 12 }])

    expect(
      monthlyApplicationsFromRaw({
        charts: { applicationTrend: { empty: true, points: [{ month: '2026-11', applications: 1 }] } },
      }),
    ).toEqual([])
  })

  it('parses hiring trend and sources', () => {
    expect(
      hiringTrendFromRaw({
        charts: { hiringTrend: [{ month: 'Mar', offers: 5, hired: 2 }] },
      }),
    ).toEqual([{ month: 'Mar', offers: 5, hired: 2 }])

    expect(
      hiringTrendFromRaw({
        charts: {
          hiringTrend: { empty: false, points: [{ month: '2026-11', hires: 2 }] },
        },
      }),
    ).toEqual([{ month: '2026-11', offers: 0, hired: 2 }])

    expect(
      candidateSourcesFromRaw({
        charts: { sourceDistribution: [{ source: 'LinkedIn', candidates: 9 }] },
      }),
    ).toEqual([{ name: 'LinkedIn', value: 9 }])

    expect(
      candidateSourcesFromRaw({
        charts: {
          sourceDistribution: {
            empty: false,
            items: [{ source: 'LINKEDIN', candidates: 20 }],
          },
        },
      }),
    ).toEqual([{ name: 'LINKEDIN', value: 20 }])
  })
})
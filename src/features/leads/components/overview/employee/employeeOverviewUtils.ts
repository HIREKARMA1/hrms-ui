import type {
  MyLeadOverviewDay,
  MyLeadOverviewMetrics,
} from '../../../api/leadsApi.types'
import { startOfThisMonth, toDateInputValue } from '../../../utils/leadActivityDates'

export const OVERVIEW_PERIODS = [
  { id: 'today', label: 'Today' },
  { id: 'yesterday', label: 'Yesterday' },
  { id: 'last7', label: 'Last 7 days' },
  { id: 'month', label: 'This month' },
  { id: 'custom', label: 'Custom range' },
] as const

export type OverviewPeriod = (typeof OVERVIEW_PERIODS)[number]['id']

export type DateRange = { fromDate: string; toDate: string }

function shiftDays(now: Date, days: number): string {
  return toDateInputValue(new Date(now.getFullYear(), now.getMonth(), now.getDate() + days))
}

/** Date range of a preset period; custom keeps the range the user picked. */
export function rangeForPeriod(
  period: OverviewPeriod,
  custom: DateRange,
  now = new Date(),
): DateRange {
  const today = toDateInputValue(now)
  switch (period) {
    case 'today':
      return { fromDate: today, toDate: today }
    case 'yesterday': {
      const yesterday = shiftDays(now, -1)
      return { fromDate: yesterday, toDate: yesterday }
    }
    case 'last7':
      return { fromDate: shiftDays(now, -6), toDate: today }
    case 'month':
      return { fromDate: startOfThisMonth(now), toDate: today }
    case 'custom':
      return custom
  }
}

export type OverviewKpiKey = keyof MyLeadOverviewMetrics

export const OVERVIEW_KPIS: Array<{ key: OverviewKpiKey; label: string }> = [
  { key: 'calls', label: 'Calls made' },
  { key: 'leadsCreated', label: 'Leads created' },
  { key: 'jdsReceived', label: 'JDs received' },
  { key: 'followUpsDone', label: 'Follow-ups done' },
  { key: 'notInterested', label: 'Not interested' },
  { key: 'notHiring', label: 'Not hiring' },
  { key: 'futureHiring', label: 'Future hiring' },
]

/** Change vs yesterday; for not interested / not hiring a rise is bad. */
export function kpiDelta(key: OverviewKpiKey, today: number, yesterday: number) {
  const diff = today - yesterday
  const lowerIsBetter = key === 'notInterested' || key === 'notHiring'
  const tone: 'up' | 'down' | 'flat' =
    diff === 0 ? 'flat' : diff > 0 !== lowerIsBetter ? 'up' : 'down'
  const pct = yesterday === 0 ? null : Math.round((Math.abs(diff) / yesterday) * 100)
  return { diff, tone, pct }
}

/** "9 AM", "12 PM", "5 PM". */
export function formatHour(hour: number): string {
  const suffix = hour < 12 ? 'AM' : 'PM'
  const h = hour % 12 === 0 ? 12 : hour % 12
  return `${h} ${suffix}`
}

/** Working-hours window for the hourly chart, widened to include any call outside it. */
export function visibleHours(rows: Array<{ hour: number; calls: number }>): number[] {
  const active = rows.filter((row) => row.calls > 0).map((row) => row.hour)
  const start = Math.min(9, ...active)
  const end = Math.max(19, ...active)
  return Array.from({ length: end - start + 1 }, (_, index) => start + index)
}

export const OVERVIEW_CSV_HEADERS = [
  'Date',
  'Calls',
  'Leads created',
  'JDs received',
  'Follow-ups done',
  'Not interested',
  'Not hiring',
  'Future hiring',
  'Day',
]

export function overviewCsvRows(days: MyLeadOverviewDay[], totals: MyLeadOverviewMetrics) {
  const metrics = (row: MyLeadOverviewMetrics) => [
    row.calls,
    row.leadsCreated,
    row.jdsReceived,
    row.followUpsDone,
    row.notInterested,
    row.notHiring,
    row.futureHiring,
  ]
  return [
    ...days.map((day) => [day.date, ...metrics(day), day.offDay ?? 'Working day']),
    ['Total', ...metrics(totals), ''],
  ]
}

/** "10:42 AM" in the browser's time zone. */
export function formatEventTime(iso: string): string {
  return new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
}

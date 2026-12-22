/**
 * Employee Leads Overview: the caller's own calls, leads, JDs and outcomes, today vs yesterday,
 * a date-wise table for the chosen period, hourly calls and today's activity feed.
 */

import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarClock,
  CalendarRange,
  Download,
  FileText,
  Minus,
  PhoneCall,
  RotateCw,
  ThumbsDown,
  UserPlus,
  UserX,
  type LucideIcon,
} from 'lucide-react'
import { useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { csvFilename, downloadCsv } from '@/features/leave/utils/downloadCsv'
import { cn } from '@/lib/utils'
import { getApiErrorMessage } from '@/services/api/errors'

import { useGetMyLeadOverviewQuery } from '../../../api/leadsApi'
import type { MyLeadOverviewDay, MyLeadOverviewMetrics } from '../../../api/leadsApi.types'
import type { LeadsPageTabId } from '../../../hooks/useLeadsPageTabs'
import { formatActivityDate, toDateInputValue } from '../../../utils/leadActivityDates'
import { LeadsOverviewCard } from '../LeadsOverviewCard'
import { OVERVIEW_FOCUS, OVERVIEW_MOTION } from '../leadsOverviewUi'
import { CallbacksDueCard } from './CallbacksDueCard'
import { CallOutcomesCard, CallsByHourCard, TodayActivityCard } from './EmployeeOverviewCharts'
import {
  kpiDelta,
  OVERVIEW_CSV_HEADERS,
  OVERVIEW_KPIS,
  OVERVIEW_PERIODS,
  overviewCsvRows,
  rangeForPeriod,
  type DateRange,
  type OverviewKpiKey,
  type OverviewPeriod,
} from './employeeOverviewUtils'

const KPI_ICONS: Record<OverviewKpiKey, LucideIcon> = {
  calls: PhoneCall,
  leadsCreated: UserPlus,
  jdsReceived: FileText,
  followUpsDone: RotateCw,
  notInterested: ThumbsDown,
  notHiring: UserX,
  futureHiring: CalendarClock,
}

const TABLE_COLUMNS: Array<{ key: OverviewKpiKey; label: string }> = [
  { key: 'calls', label: 'Calls' },
  { key: 'leadsCreated', label: 'Leads created' },
  { key: 'jdsReceived', label: 'JDs' },
  { key: 'followUpsDone', label: 'Follow-ups' },
  { key: 'notInterested', label: 'Not interested' },
  { key: 'notHiring', label: 'Not hiring' },
  { key: 'futureHiring', label: 'Future hiring' },
]

type EmployeeLeadsOverviewTabProps = {
  onNavigate: (tab: LeadsPageTabId) => void
  onOpenLead: (leadId: string) => void
}

export function EmployeeLeadsOverviewTab({ onNavigate, onOpenLead }: EmployeeLeadsOverviewTabProps) {
  const [period, setPeriod] = useState<OverviewPeriod>('last7')
  const [custom, setCustom] = useState<DateRange>(() => rangeForPeriod('last7', { fromDate: '', toDate: '' }))
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const range = rangeForPeriod(period, custom)
  const rangeValid = Boolean(range.fromDate && range.toDate && range.fromDate <= range.toDate)

  const { data, isFetching, error, refetch } = useGetMyLeadOverviewQuery(range, { skip: !rangeValid })
  const loading = isFetching && !data
  const todayDate = data?.todayDate ?? toDateInputValue(new Date())
  const activeDate = selectedDate ?? todayDate

  const kpis = useMemo(() => {
    if (!data) return null
    if (activeDate === data.todayDate) {
      return { current: data.today, previous: data.yesterday as MyLeadOverviewMetrics | null }
    }
    const index = data.days.findIndex((day) => day.date === activeDate)
    if (index < 0) return { current: data.today, previous: data.yesterday }
    return { current: data.days[index]!, previous: data.days[index + 1] ?? null }
  }, [data, activeDate])

  function choosePeriod(next: OverviewPeriod) {
    if (next === 'custom') setCustom(range)
    setPeriod(next)
    setSelectedDate(null)
  }

  function exportCsv() {
    if (!data) return
    downloadCsv(
      csvFilename(`my-leads-overview-${data.fromDate}-to-${data.toDate}`),
      OVERVIEW_CSV_HEADERS,
      overviewCsvRows(data.days, data.totals),
    )
  }

  const kpiTitle =
    activeDate === todayDate ? 'Today' : `${formatActivityDate(activeDate)}`
  const compareLabel = activeDate === todayDate ? 'vs yesterday' : 'vs previous day'

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 rounded-2xl border border-[#E2E6EF] bg-white px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Period">
          {OVERVIEW_PERIODS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => choosePeriod(item.id)}
              aria-pressed={period === item.id}
              className={cn(
                'h-9 rounded-lg px-3 text-[13px] font-medium',
                OVERVIEW_MOTION,
                OVERVIEW_FOCUS,
                period === item.id
                  ? 'bg-[#0F766E] text-white'
                  : 'bg-[#F7F8FC] text-[#475467] hover:bg-[#EEF0F6]',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {period === 'custom' ? (
            <div className="flex items-center gap-2">
              <Input
                type="date"
                aria-label="From date"
                value={custom.fromDate}
                max={custom.toDate || undefined}
                onChange={(e) => setCustom((value) => ({ ...value, fromDate: e.target.value }))}
                className="h-9 w-[150px]"
              />
              <span className="text-xs text-[#667085]">to</span>
              <Input
                type="date"
                aria-label="To date"
                value={custom.toDate}
                min={custom.fromDate || undefined}
                onChange={(e) => setCustom((value) => ({ ...value, toDate: e.target.value }))}
                className="h-9 w-[150px]"
              />
            </div>
          ) : null}
          <Button
            type="button"
            variant="outline"
            className="h-9 gap-2"
            disabled={!data}
            onClick={exportCsv}
          >
            <Download className="h-4 w-4" />
            Export
          </Button>
        </div>
      </div>
      {!rangeValid ? (
        <p className="text-xs text-hrms-danger">Pick a From date on or before the To date.</p>
      ) : null}

      {error ? (
        <div className="rounded-xl border border-hrms-danger/30 bg-red-50 p-4 text-sm text-hrms-danger">
          {getApiErrorMessage(error, 'Could not load your lead overview.')}{' '}
          <button type="button" className="underline" onClick={() => void refetch()}>
            Retry
          </button>
        </div>
      ) : null}

      <CallbacksDueCard
        items={data?.callbacksDue ?? []}
        total={data?.callbacksDueCount ?? 0}
        upcoming={data?.callbacksUpcoming7d ?? 0}
        loading={loading}
        onOpenLead={onOpenLead}
      />

      <section aria-label={`${kpiTitle} summary`}>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-[15px] font-bold text-[#17213A]">{kpiTitle}</h2>
          {selectedDate && selectedDate !== todayDate ? (
            <button
              type="button"
              onClick={() => setSelectedDate(null)}
              className={cn('text-[13px] font-semibold text-[#0F766E] hover:underline', OVERVIEW_FOCUS)}
            >
              Back to today
            </button>
          ) : null}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-7">
          {OVERVIEW_KPIS.map((kpi) => (
            <KpiCard
              key={kpi.key}
              kpiKey={kpi.key}
              label={kpi.label}
              icon={KPI_ICONS[kpi.key]}
              value={kpis?.current[kpi.key]}
              previous={kpis?.previous?.[kpi.key]}
              compareLabel={compareLabel}
              loading={loading}
            />
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <LeadsOverviewCard
          variant="overview"
          icon={CalendarRange}
          title="Date-wise activity"
          subtitle="Click a date to see its numbers above"
          className="xl:col-span-2"
          bodyClassName="p-0"
          headerExtra={
            isFetching ? <span className="text-xs text-[#667085]">Refreshing…</span> : null
          }
        >
          <DayTable
            days={data?.days ?? []}
            totals={data?.totals}
            todayDate={todayDate}
            selectedDate={activeDate}
            loading={loading}
            onSelect={(date) => setSelectedDate(date === todayDate ? null : date)}
          />
        </LeadsOverviewCard>
        <TodayActivityCard
          events={data?.activityToday ?? []}
          onViewAll={() => onNavigate('My Leads')}
          onOpenLead={onOpenLead}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <CallsByHourCard rows={data?.callsByHour ?? []} />
        <CallOutcomesCard rows={data?.outcomesToday ?? []} />
      </div>
    </div>
  )
}

function KpiCard({
  kpiKey,
  label,
  icon: Icon,
  value,
  previous,
  compareLabel,
  loading,
}: {
  kpiKey: OverviewKpiKey
  label: string
  icon: LucideIcon
  value: number | undefined
  previous: number | undefined
  compareLabel: string
  loading: boolean
}) {
  const delta = value !== undefined && previous !== undefined ? kpiDelta(kpiKey, value, previous) : null
  const DeltaIcon = !delta || delta.tone === 'flat' ? Minus : delta.diff > 0 ? ArrowUpRight : ArrowDownRight

  return (
    <div className="flex flex-col gap-2 rounded-[14px] border border-[#E2E6EF] bg-white p-4">
      <div className="flex items-center gap-2">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#CCFBF1] text-[#0F766E]">
          <Icon className="h-4 w-4" aria-hidden />
        </span>
        <span className="min-w-0 truncate text-[12.5px] font-medium text-[#667085]">{label}</span>
      </div>
      <span className="text-2xl font-bold leading-none tabular-nums text-[#17213A]">
        {loading || value === undefined ? '—' : value}
      </span>
      {delta ? (
        <span
          className={cn(
            'inline-flex items-center gap-1 text-[11.5px] font-medium',
            delta.tone === 'up' && 'text-[#047857]',
            delta.tone === 'down' && 'text-[#B42318]',
            delta.tone === 'flat' && 'text-[#667085]',
          )}
        >
          <DeltaIcon className="h-3.5 w-3.5" aria-hidden />
          {delta.diff === 0
            ? 'No change'
            : `${delta.diff > 0 ? '+' : '−'}${Math.abs(delta.diff)}${delta.pct !== null ? ` (${delta.pct}%)` : ''}`}
          <span className="font-normal text-[#667085]">{compareLabel}</span>
        </span>
      ) : (
        <span className="text-[11.5px] text-[#98A2B3]">{loading ? '' : `No data ${compareLabel}`}</span>
      )}
    </div>
  )
}

function DayTable({
  days,
  totals,
  todayDate,
  selectedDate,
  loading,
  onSelect,
}: {
  days: MyLeadOverviewDay[]
  totals: MyLeadOverviewMetrics | undefined
  todayDate: string
  selectedDate: string
  loading: boolean
  onSelect: (date: string) => void
}) {
  if (loading) {
    return <p className="px-5 py-10 text-center text-sm text-[#667085]">Loading…</p>
  }
  if (days.length === 0) {
    return <p className="px-5 py-10 text-center text-sm text-[#667085]">No dates in this period.</p>
  }
  return (
    <div className="max-h-[460px] overflow-auto">
      <table className="w-full min-w-[760px] border-collapse text-sm">
        <thead className="sticky top-0 z-10">
          <tr className="border-b border-[#E2E6EF] bg-[#F7F8FC] text-xs font-semibold text-[#475467]">
            <th className="px-4 py-2.5 text-left">Date</th>
            {TABLE_COLUMNS.map((column) => (
              <th key={column.key} className="px-2 py-2.5 text-center">
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {days.map((day) => {
            const isToday = day.date === todayDate
            const isSelected = day.date === selectedDate
            return (
              <tr
                key={day.date}
                className={cn(
                  'border-b border-[#E2E6EF]/60 last:border-0',
                  day.offDay && 'bg-[#F7F8FC] text-[#98A2B3]',
                  isToday && 'bg-[#F0FDFA]',
                  isSelected && 'shadow-[inset_3px_0_0_#0F766E]',
                )}
              >
                <td className="px-4 py-2.5 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => onSelect(day.date)}
                    aria-pressed={isSelected}
                    className={cn(
                      'inline-flex items-center gap-2 rounded-md text-left font-medium tabular-nums hover:underline',
                      day.offDay ? 'text-[#98A2B3]' : 'text-[#17213A]',
                      OVERVIEW_FOCUS,
                    )}
                  >
                    {formatActivityDate(day.date)}
                    {isToday ? (
                      <span className="rounded-full bg-[#0F766E] px-2 py-0.5 text-[10px] font-semibold text-white">
                        Today
                      </span>
                    ) : null}
                    {day.offDay ? (
                      <span className="rounded-full bg-[#EEF0F6] px-2 py-0.5 text-[10px] font-medium text-[#667085]">
                        {day.offDay}
                      </span>
                    ) : null}
                  </button>
                </td>
                {TABLE_COLUMNS.map((column) => (
                  <td key={column.key} className="px-2 py-2.5 text-center tabular-nums">
                    {day.offDay && day[column.key] === 0 ? '—' : day[column.key]}
                  </td>
                ))}
              </tr>
            )
          })}
        </tbody>
        {totals ? (
          <tfoot className="sticky bottom-0">
            <tr className="border-t border-[#E2E6EF] bg-white font-semibold text-[#17213A]">
              <td className="px-4 py-2.5">Total</td>
              {TABLE_COLUMNS.map((column) => (
                <td key={column.key} className="px-2 py-2.5 text-center tabular-nums">
                  {totals[column.key]}
                </td>
              ))}
            </tr>
          </tfoot>
        ) : null}
      </table>
    </div>
  )
}

import { useMemo, useState } from 'react'
import { BarChart3, CalendarRange, RotateCcw, Users } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { EMPLOYEE_MAX_TAKE, useListEmployeesQuery } from '@/features/employees/api/employeesApi'
import { useAuthenticatedUser } from '@/features/auth/hooks/useAuthenticatedUser'
import { useOptionalFeatureAccess } from '@/features/rbac/hooks/useFeatureAccess'
import { cn } from '@/lib/utils'

import { useGetLeadEmployeeAnalyticsQuery } from '../../api/leadsApi'
import { useListLeadCallStatusesQuery } from '../../api/leadCallStatusesApi'
import type { LeadEmployeeAnalyticsRow } from '../../api/leadsApi.types'
import { leadsCallStatusColor } from '../../constants/leadsOverviewStatusColors'
import { useLeads } from '../../hooks/useLeads'
import type { LeadsPageTabId } from '../../hooks/useLeadsPageTabs'

type LeadsTeamPerformanceTabProps = {
  onNavigate?: (tab: LeadsPageTabId) => void
}

function toDateInputValue(date: Date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function defaultFromDate() {
  const d = new Date()
  d.setDate(d.getDate() - 29)
  return toDateInputValue(d)
}

function statusCount(
  row: LeadEmployeeAnalyticsRow,
  callStatusId: string | null,
  name: string,
) {
  if (callStatusId === null) return row.unsetCount
  const byId = row.byCallStatus.find((item) => item.callStatusId === callStatusId)
  if (byId) return byId.count
  return row.byCallStatus.find((item) => item.name === name)?.count ?? 0
}

const FIELD =
  'h-10 w-full rounded-lg border border-hrms-border bg-white px-3 text-sm text-hrms-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hrms-focus'
const CARD =
  'overflow-hidden rounded-xl border border-hrms-border bg-white shadow-sm'
const CARD_HEAD =
  'flex items-center gap-3 border-b border-hrms-border px-4 py-3'

export function LeadsTeamPerformanceTab({ onNavigate }: LeadsTeamPerformanceTabProps) {
  const { canAccess } = useOptionalFeatureAccess()
  const canView = canAccess('leads.analytics')
  const { setListQuery } = useLeads()
  const { user } = useAuthenticatedUser()
  const canListEmployees = Boolean(user?.permissions?.includes('employees:read'))

  const [fromDate, setFromDate] = useState(defaultFromDate)
  const [toDate, setToDate] = useState(() => toDateInputValue(new Date()))
  const [employeeFilter, setEmployeeFilter] = useState('All')

  const { data: callStatusesPage } = useListLeadCallStatusesQuery(
    { isActive: true },
    { skip: !canView },
  )
  const callStatuses = callStatusesPage?.items ?? []

  const { data: employeesPage } = useListEmployeesQuery(
    { skip: 0, take: EMPLOYEE_MAX_TAKE },
    { skip: !canView || !canListEmployees },
  )

  const queryArgs = useMemo(
    () => ({
      fromDate: fromDate || undefined,
      toDate: toDate || undefined,
      assignedEmployeeId: employeeFilter === 'All' ? undefined : employeeFilter,
    }),
    [fromDate, toDate, employeeFilter],
  )

  const { data, isFetching, isError, error, refetch } = useGetLeadEmployeeAnalyticsQuery(
    queryArgs,
    { skip: !canView },
  )

  const employeeOptions = useMemo(() => {
    const fromApi = (employeesPage?.items ?? []).map((item) => ({
      id: item.server.id,
      label:
        `${item.profile.firstName} ${item.profile.lastName}`.trim() ||
        item.server.employeeCode,
      code: item.server.employeeCode,
    }))
    if (fromApi.length > 0) {
      return fromApi.sort((a, b) => a.label.localeCompare(b.label))
    }
    return (data?.byEmployee ?? [])
      .filter((row) => row.employeeId)
      .map((row) => ({
        id: row.employeeId as string,
        label: row.employeeName,
        code: row.employeeCode ?? '',
      }))
  }, [employeesPage?.items, data?.byEmployee])

  const statusTotalsSorted = useMemo(() => {
    return [...(data?.totals.byCallStatus ?? [])]
      .filter((row) => row.count > 0)
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
  }, [data?.totals.byCallStatus])

  const topStatus = statusTotalsSorted[0] ?? null

  /** Only statuses that appear in the filtered data — keeps the matrix readable. */
  const matrixColumns = useMemo(() => {
    const counted = new Map<string, { id: string | null; name: string; total: number }>()
    for (const row of data?.totals.byCallStatus ?? []) {
      if (row.count <= 0) continue
      const key = row.callStatusId ?? '__unset__'
      counted.set(key, {
        id: row.callStatusId,
        name: row.name,
        total: row.count,
      })
    }
    const ordered = callStatuses
      .map((item) => counted.get(item.id))
      .filter(Boolean) as Array<{ id: string | null; name: string; total: number }>
    const unset = counted.get('__unset__')
    if (unset) ordered.push(unset)
    // Include any counted status not in the active taxonomy list
    for (const [key, value] of counted) {
      if (key === '__unset__') continue
      if (!ordered.some((col) => col.id === value.id)) ordered.push(value)
    }
    return ordered
  }, [callStatuses, data?.totals.byCallStatus])

  const dailyMax = Math.max(1, ...(data?.daily ?? []).map((row) => row.total))
  const statusMixMax = Math.max(1, ...statusTotalsSorted.map((row) => row.count))

  function drillToEmployee(employeeId: string | null) {
    setListQuery({
      page: 1,
      assignedEmployeeId: employeeId ?? undefined,
    })
    onNavigate?.('All Leads')
  }

  if (!canView) {
    return (
      <p className="rounded-xl border border-hrms-border bg-white px-4 py-8 text-center text-sm text-hrms-text-muted">
        You do not have permission to view lead analytics.
      </p>
    )
  }

  const loading = isFetching && !data

  return (
    <div className="flex flex-col gap-4">
      {/* Filters — single aligned row */}
      <div className={cn(CARD, 'px-4 py-3')}>
        <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_minmax(12rem,1.4fr)_auto]">
          <label className="flex flex-col gap-1.5">
            <span className="text-[11px] font-semibold tracking-wide text-hrms-text-muted uppercase">
              From
            </span>
            <Input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className={FIELD}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[11px] font-semibold tracking-wide text-hrms-text-muted uppercase">
              To
            </span>
            <Input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className={FIELD}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[11px] font-semibold tracking-wide text-hrms-text-muted uppercase">
              Employee
            </span>
            <select
              className={FIELD}
              value={employeeFilter}
              onChange={(e) => setEmployeeFilter(e.target.value)}
            >
              <option value="All">All employees</option>
              {employeeOptions.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                  {item.code ? ` (${item.code})` : ''}
                </option>
              ))}
            </select>
          </label>
          <Button
            type="button"
            variant="outline"
            className="h-10 gap-2 px-4"
            onClick={() => {
              setFromDate(defaultFromDate())
              setToDate(toDateInputValue(new Date()))
              setEmployeeFilter('All')
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </Button>
        </div>
      </div>

      {isError ? (
        <div className="rounded-xl border border-hrms-danger/30 bg-red-50 p-4 text-sm text-hrms-danger">
          {(error as { data?: { message?: string } })?.data?.message ??
            'Could not load employee analytics.'}{' '}
          <button type="button" className="underline" onClick={() => void refetch()}>
            Retry
          </button>
        </div>
      ) : null}

      {/* KPI strip — always 4 equal tiles */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiTile label="Total leads" value={data?.totals.total ?? 0} loading={loading} />
        <KpiTile label="Assigned" value={data?.totals.assigned ?? 0} loading={loading} />
        <KpiTile label="Unassigned" value={data?.totals.unassigned ?? 0} loading={loading} />
        <KpiTile
          label={topStatus?.name ?? 'Top status'}
          value={topStatus?.count ?? 0}
          loading={loading}
          accent
        />
      </div>

      {/* Date-wise + Status mix side by side */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className={CARD}>
          <div className={CARD_HEAD}>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#CCFBF1] text-[#0F766E]">
              <CalendarRange className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-hrms-navy">Date-wise leads</h2>
              <p className="text-xs text-hrms-text-muted">Daily volume in range</p>
            </div>
          </div>
          <div className="max-h-[280px] overflow-y-auto px-4 py-3">
            {(data?.daily.length ?? 0) === 0 ? (
              <p className="py-6 text-center text-sm text-hrms-text-muted">
                No leads in this date range.
              </p>
            ) : (
              <ul className="space-y-2">
                {(data?.daily ?? []).map((row) => {
                  const widthPct = (row.total / dailyMax) * 100
                  return (
                    <li key={row.date} className="grid grid-cols-[5.5rem_1fr_2rem] items-center gap-2">
                      <span className="text-xs tabular-nums text-hrms-text-muted">{row.date}</span>
                      <div className="h-2.5 overflow-hidden rounded-full bg-hrms-page">
                        <div
                          className="h-full rounded-full bg-[#0F766E]"
                          style={{
                            width: `${widthPct}%`,
                            minWidth: row.total > 0 ? 4 : 0,
                          }}
                        />
                      </div>
                      <span className="text-right text-xs font-bold tabular-nums text-hrms-navy">
                        {row.total}
                      </span>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </section>

        <section className={CARD}>
          <div className={CARD_HEAD}>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#CCFBF1] text-[#0F766E]">
              <BarChart3 className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-hrms-navy">Status mix</h2>
              <p className="text-xs text-hrms-text-muted">Counts with activity only</p>
            </div>
          </div>
          <div className="max-h-[280px] overflow-y-auto px-4 py-3">
            {statusTotalsSorted.length === 0 ? (
              <p className="py-6 text-center text-sm text-hrms-text-muted">No status counts yet.</p>
            ) : (
              <ul className="space-y-2">
                {statusTotalsSorted.map((row, index) => {
                  const widthPct = (row.count / statusMixMax) * 100
                  const color = leadsCallStatusColor(row.name, index)
                  return (
                    <li
                      key={`${row.callStatusId ?? 'unset'}-${row.name}`}
                      className="grid grid-cols-[minmax(0,1fr)_1fr_2rem] items-center gap-2"
                    >
                      <span className="truncate text-xs font-medium text-hrms-navy" title={row.name}>
                        {row.name}
                      </span>
                      <div className="h-2.5 overflow-hidden rounded-full bg-hrms-page">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${widthPct}%`,
                            backgroundColor: color,
                            minWidth: row.count > 0 ? 4 : 0,
                          }}
                        />
                      </div>
                      <span className="text-right text-xs font-bold tabular-nums text-hrms-navy">
                        {row.count}
                      </span>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </section>
      </div>

      {/* Employee matrix */}
      <section className={CARD}>
        <div className={CARD_HEAD}>
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#CCFBF1] text-[#0F766E]">
            <Users className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-bold text-hrms-navy">Employee performance</h2>
            <p className="text-xs text-hrms-text-muted">
              Statuses with counts only · click a row to open All Leads
            </p>
          </div>
          {isFetching ? (
            <span className="text-xs font-medium text-hrms-text-muted">Refreshing…</span>
          ) : null}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-hrms-border bg-hrms-page">
                <th className="sticky left-0 z-10 bg-hrms-page px-4 py-2.5 text-left text-xs font-semibold text-hrms-text-secondary">
                  Employee
                </th>
                <th className="px-2 py-2.5 text-center text-xs font-semibold text-hrms-text-secondary">
                  Total
                </th>
                {matrixColumns.map((col) => (
                  <th
                    key={col.id ?? 'unset'}
                    className="max-w-[7rem] px-2 py-2.5 text-center text-xs font-semibold text-hrms-text-secondary"
                    title={col.name}
                  >
                    <span className="line-clamp-2 leading-tight">{col.name}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(data?.byEmployee ?? []).map((row) => (
                <tr
                  key={row.employeeId ?? 'unassigned'}
                  className="cursor-pointer border-b border-hrms-border/50 transition-colors hover:bg-hrms-row-hover last:border-0"
                  onClick={() => drillToEmployee(row.employeeId)}
                >
                  <td className="sticky left-0 z-10 bg-white px-4 py-2.5 whitespace-nowrap">
                    <span className="font-medium text-hrms-navy">{row.employeeName}</span>
                    {row.employeeCode ? (
                      <span className="ml-1.5 text-xs text-hrms-text-muted">
                        ({row.employeeCode})
                      </span>
                    ) : null}
                  </td>
                  <td className="px-2 py-2.5 text-center text-sm font-semibold tabular-nums text-hrms-navy">
                    {row.total}
                  </td>
                  {matrixColumns.map((col, index) => {
                    const count = statusCount(row, col.id, col.name)
                    return (
                      <td key={col.id ?? 'unset'} className="px-2 py-2.5 text-center tabular-nums">
                        {count > 0 ? (
                          <span
                            className="inline-flex h-6 min-w-[1.75rem] items-center justify-center rounded-md px-1.5 text-xs font-semibold"
                            style={{
                              backgroundColor: `${leadsCallStatusColor(col.name, index)}1F`,
                              color: leadsCallStatusColor(col.name, index),
                            }}
                          >
                            {count}
                          </span>
                        ) : (
                          <span className="text-xs text-hrms-text-muted/50">—</span>
                        )}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          {!isFetching && (data?.byEmployee.length ?? 0) === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-hrms-text-muted">
              No employee performance data for these filters.
            </p>
          ) : null}
        </div>
      </section>
    </div>
  )
}

function KpiTile({
  label,
  value,
  loading,
  accent,
}: {
  label: string
  value: number
  loading?: boolean
  accent?: boolean
}) {
  return (
    <div
      className={cn(
        'flex h-[88px] flex-col justify-center rounded-xl border px-4',
        accent
          ? 'border-[#99F6E4] bg-[#F0FDFA]'
          : 'border-hrms-border bg-white shadow-sm',
      )}
    >
      <p className="truncate text-xs font-medium text-hrms-text-muted" title={label}>
        {label}
      </p>
      <p className="mt-1 text-2xl font-bold tabular-nums leading-none text-hrms-navy">
        {loading ? '—' : value}
      </p>
    </div>
  )
}

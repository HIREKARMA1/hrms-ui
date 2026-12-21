/**
 * Lead activity report (Manager, HR, Super Admin): leads created and called per employee per
 * date, plus today's cards. Every number drills down to the matching lead list.
 */

import { CalendarRange, PhoneCall, RotateCcw, Sparkles, TriangleAlert } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuthenticatedUser } from '@/features/auth/hooks/useAuthenticatedUser'
import { EMPLOYEE_MAX_TAKE, useListEmployeesQuery } from '@/features/employees/api/employeesApi'
import { cn } from '@/lib/utils'
import { getApiErrorMessage } from '@/services/api/errors'

import { useGetLeadActivityQuery } from '../../api/leadsApi'
import { leadsCallStatusColor } from '../../constants/leadsOverviewStatusColors'
import type { LeadsListQuery } from '../../context/leadsContext'
import { useLeads } from '../../hooks/useLeads'
import type { LeadsPageTabId } from '../../hooks/useLeadsPageTabs'
import {
  formatActivityDate,
  startOfThisMonth,
  toDateInputValue,
} from '../../utils/leadActivityDates'
import { CLEARED_DRILL_FILTERS } from '../../utils/leadsTabListQuery'

const FIELD =
  'h-10 w-full rounded-lg border border-hrms-border bg-white px-3 text-sm text-hrms-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hrms-focus'
const CARD = 'overflow-hidden rounded-xl border border-hrms-border bg-white shadow-sm'
const CARD_HEAD = 'flex items-center gap-3 border-b border-hrms-border px-4 py-3'
const LABEL = 'text-[11px] font-semibold tracking-wide text-hrms-text-muted uppercase'

type LeadsActivityTabProps = {
  /** List tab that drill-downs open (All Leads or Team Leads). */
  listTab: LeadsPageTabId
  onNavigate: (tab: LeadsPageTabId) => void
}

export function LeadsActivityTab({ listTab, onNavigate }: LeadsActivityTabProps) {
  const { setListQuery } = useLeads()
  const { user } = useAuthenticatedUser()
  const canListEmployees = Boolean(user?.permissions?.includes('employees:read'))
  const [fromDate, setFromDate] = useState(startOfThisMonth)
  const [toDate, setToDate] = useState(() => toDateInputValue(new Date()))
  const [employeeId, setEmployeeId] = useState('')
  const rangeValid = Boolean(fromDate && toDate && fromDate <= toDate)

  const { data, isFetching, error, refetch } = useGetLeadActivityQuery(
    { fromDate, toDate, employeeId: employeeId || undefined },
    { skip: !rangeValid },
  )
  const { data: employeesPage } = useListEmployeesQuery(
    { skip: 0, take: EMPLOYEE_MAX_TAKE },
    { skip: !canListEmployees },
  )

  const employeeOptions = useMemo(() => {
    const rows = (employeesPage?.items ?? []).map((item) => ({
      id: item.server.id,
      code: item.server.employeeCode,
      name: `${item.profile.firstName} ${item.profile.lastName}`.trim() || item.server.employeeCode,
    }))
    const source =
      rows.length > 0
        ? rows
        : (data?.employees ?? []).map((row) => ({
            id: row.id,
            code: row.employeeCode,
            name: row.name,
          }))
    return [...source].sort((a, b) => a.name.localeCompare(b.name))
  }, [employeesPage?.items, data?.employees])

  const nameById = useMemo(() => {
    const map = new Map<string, string>()
    for (const row of data?.employees ?? []) map.set(row.id, row.name)
    return map
  }, [data?.employees])
  const statusById = useMemo(
    () => new Map((data?.callStatuses ?? []).map((row) => [row.id, row])),
    [data?.callStatuses],
  )

  function drill(patch: Partial<LeadsListQuery>) {
    setListQuery({
      ...CLEARED_DRILL_FILTERS,
      assignedEmployeeId: undefined,
      search: '',
      status: 'All',
      priority: 'All',
      ...patch,
      page: 1,
    })
    onNavigate(listTab)
  }
  const drillCreated = (employee: string, date: string) =>
    drill({ createdByEmployeeId: employee, createdFrom: date, createdTo: date })
  const drillCalled = (employee: string, date: string) =>
    drill({ calledOn: date, calledByEmployeeId: employee })
  const drillNeedsAction = (employee: string) =>
    drill({ assignedEmployeeId: employee, needsAction: true })

  const loading = isFetching && !data
  const today = data?.today ?? toDateInputValue(new Date())
  const todayRows = data?.todayByEmployee ?? []

  return (
    <div className="flex flex-col gap-4">
      <div className={cn(CARD, 'px-4 py-3')}>
        <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_minmax(12rem,1.4fr)_auto]">
          <label className="flex flex-col gap-1.5">
            <span className={LABEL}>From</span>
            <Input
              type="date"
              value={fromDate}
              max={toDate || undefined}
              onChange={(e) => setFromDate(e.target.value)}
              className={FIELD}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={LABEL}>To</span>
            <Input
              type="date"
              value={toDate}
              min={fromDate || undefined}
              onChange={(e) => setToDate(e.target.value)}
              className={FIELD}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={LABEL}>Employee</span>
            <select
              className={FIELD}
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
            >
              <option value="">All employees</option>
              {employeeOptions.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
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
              setFromDate(startOfThisMonth())
              setToDate(toDateInputValue(new Date()))
              setEmployeeId('')
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </Button>
        </div>
        {!rangeValid ? (
          <p className="mt-2 text-xs text-hrms-danger">Pick a From date on or before the To date.</p>
        ) : null}
      </div>

      {error ? (
        <div className="rounded-xl border border-hrms-danger/30 bg-red-50 p-4 text-sm text-hrms-danger">
          {getApiErrorMessage(error, 'Could not load lead activity.')}{' '}
          <button type="button" className="underline" onClick={() => void refetch()}>
            Retry
          </button>
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <KpiTile
          icon={<Sparkles className="h-4 w-4" />}
          label="Generated today"
          value={data?.totals.generatedToday}
          loading={loading}
          accent
        />
        <KpiTile
          icon={<PhoneCall className="h-4 w-4" />}
          label="Called today"
          value={data?.totals.calledToday}
          loading={loading}
          accent
        />
        <KpiTile
          icon={<TriangleAlert className="h-4 w-4" />}
          label="Needs action"
          value={data?.totals.needsAction}
          loading={loading}
        />
        <KpiTile label="Created in range" value={data?.totals.created} loading={loading} />
        <KpiTile label="Called in range" value={data?.totals.called} loading={loading} />
      </div>

      <section className={CARD}>
        <div className={CARD_HEAD}>
          <IconBadge>
            <PhoneCall className="h-4 w-4" />
          </IconBadge>
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-bold text-hrms-navy">Today · {formatActivityDate(today)}</h2>
            <p className="text-xs text-hrms-text-muted">
              Needs action = assigned leads with no call status or a follow-up status
            </p>
          </div>
        </div>
        {todayRows.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-hrms-text-muted">
            {loading ? 'Loading…' : 'No lead activity today.'}
          </p>
        ) : (
          <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">
            {todayRows.map((row) => (
              <div
                key={row.employeeId}
                className="rounded-xl border border-hrms-border bg-hrms-page/60 px-4 py-3"
              >
                <p className="truncate text-sm font-semibold text-hrms-navy">
                  {nameById.get(row.employeeId) ?? 'Employee'}
                </p>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  <CountButton
                    label="Generated"
                    value={row.generated}
                    onClick={() => drillCreated(row.employeeId, today)}
                  />
                  <CountButton
                    label="Called"
                    value={row.called}
                    onClick={() => drillCalled(row.employeeId, today)}
                  />
                  <CountButton
                    label="Needs action"
                    value={row.needsAction}
                    tone="warn"
                    onClick={() => drillNeedsAction(row.employeeId)}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className={CARD}>
        <div className={CARD_HEAD}>
          <IconBadge>
            <CalendarRange className="h-4 w-4" />
          </IconBadge>
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-bold text-hrms-navy">Date-wise activity</h2>
            <p className="text-xs text-hrms-text-muted">
              Click Created or Called to open those leads
            </p>
          </div>
          {isFetching ? (
            <span className="text-xs font-medium text-hrms-text-muted">Refreshing…</span>
          ) : null}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-hrms-border bg-hrms-page text-xs font-semibold text-hrms-text-secondary">
                <th className="px-4 py-2.5 text-left">Date</th>
                <th className="px-4 py-2.5 text-left">Employee</th>
                <th className="px-2 py-2.5 text-center">Created</th>
                <th className="px-2 py-2.5 text-center">Called</th>
                <th className="px-4 py-2.5 text-left">Call statuses set</th>
              </tr>
            </thead>
            <tbody>
              {(data?.days ?? []).map((row) => (
                <tr
                  key={`${row.date}|${row.employeeId}`}
                  className="border-b border-hrms-border/50 last:border-0"
                >
                  <td className="px-4 py-2.5 whitespace-nowrap text-hrms-text-secondary tabular-nums">
                    {formatActivityDate(row.date)}
                  </td>
                  <td className="px-4 py-2.5 whitespace-nowrap font-medium text-hrms-navy">
                    {nameById.get(row.employeeId) ?? 'Employee'}
                  </td>
                  <td className="px-2 py-2.5 text-center">
                    <CellLink
                      value={row.created}
                      onClick={() => drillCreated(row.employeeId, row.date)}
                    />
                  </td>
                  <td className="px-2 py-2.5 text-center">
                    <CellLink
                      value={row.called}
                      onClick={() => drillCalled(row.employeeId, row.date)}
                    />
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="flex flex-wrap gap-1">
                      {row.byCallStatus.map((item, index) => {
                        const name = statusById.get(item.callStatusId)?.name ?? 'Status'
                        const color = leadsCallStatusColor(name, index)
                        return (
                          <span
                            key={item.callStatusId}
                            className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium"
                            style={{ backgroundColor: `${color}1F`, color }}
                          >
                            {name}
                            <span className="font-bold tabular-nums">{item.count}</span>
                          </span>
                        )
                      })}
                      {row.byCallStatus.length === 0 ? (
                        <span className="text-xs text-hrms-text-muted/60">—</span>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!isFetching && (data?.days.length ?? 0) === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-hrms-text-muted">
              No leads created or called in this range.
            </p>
          ) : null}
        </div>
      </section>
    </div>
  )
}

function IconBadge({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#CCFBF1] text-[#0F766E]">
      {children}
    </div>
  )
}

function KpiTile({
  label,
  value,
  loading,
  accent,
  icon,
}: {
  label: string
  value: number | undefined
  loading?: boolean
  accent?: boolean
  icon?: ReactNode
}) {
  return (
    <div
      className={cn(
        'flex h-[88px] flex-col justify-center rounded-xl border px-4',
        accent ? 'border-[#99F6E4] bg-[#F0FDFA]' : 'border-hrms-border bg-white shadow-sm',
      )}
    >
      <p className="flex items-center gap-1.5 truncate text-xs font-medium text-hrms-text-muted">
        {icon}
        {label}
      </p>
      <p className="mt-1 text-2xl font-bold tabular-nums leading-none text-hrms-navy">
        {loading || value === undefined ? '—' : value}
      </p>
    </div>
  )
}

function CountButton({
  label,
  value,
  tone,
  onClick,
}: {
  label: string
  value: number
  tone?: 'warn'
  onClick: () => void
}) {
  return (
    <button
      type="button"
      disabled={value === 0}
      onClick={onClick}
      className="flex flex-col items-start rounded-lg bg-white px-2.5 py-2 text-left ring-1 ring-hrms-border transition-colors hover:bg-hrms-row-hover disabled:cursor-default disabled:hover:bg-white"
    >
      <span className="text-[11px] text-hrms-text-muted">{label}</span>
      <span
        className={cn(
          'text-lg font-bold tabular-nums',
          tone === 'warn' && value > 0 ? 'text-amber-600' : 'text-hrms-navy',
        )}
      >
        {value}
      </span>
    </button>
  )
}

function CellLink({ value, onClick }: { value: number; onClick: () => void }) {
  if (value === 0) return <span className="text-xs text-hrms-text-muted/60">—</span>
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-7 min-w-[2rem] items-center justify-center rounded-md bg-[#F0FDFA] px-2 text-sm font-semibold text-[#0F766E] tabular-nums hover:bg-[#CCFBF1]"
    >
      {value}
    </button>
  )
}

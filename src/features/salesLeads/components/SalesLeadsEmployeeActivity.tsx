import { CalendarClock } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'

import { APP_BANNER_ERROR } from '@/components/design/appUi'
import { Button } from '@/components/ui/button'
import {
  OVERVIEW_CARD,
  OVERVIEW_CARD_HEADER,
  OVERVIEW_ICON_TILE,
  OVERVIEW_SUBTITLE,
  OVERVIEW_TITLE,
} from '@/features/leads/components/overview/leadsOverviewUi'
import { LEADS_FILTER_BAR, LEADS_FILTER_INPUT, LEADS_FILTER_SELECT } from '@/features/leads/components/shared/leadsUi'
import { getApiErrorMessage } from '@/services/api/errors'
import { cn } from '@/lib/utils'

import { useGetSalesLeadAssigneesQuery, useGetSalesLeadEmployeeActivityQuery } from '../api/salesLeadsApi'
import type { ListSalesLeadsArgs, SalesLeadMeta } from '../api/salesLeadsApi.types'
import { SALES_LEAD_STATUS_META, SALES_LEAD_STATUS_ORDER } from '../constants/salesLeadStatus'
import { formatDate, localDateValue } from '../utils/salesLeadFormat'

type ActivityQuery = Pick<
  ListSalesLeadsArgs,
  'assignedEmployeeId' | 'activityEmployeeId' | 'activityFrom' | 'activityTo'
>

type TableView = 'assigned' | 'worked'

type Props = {
  meta: SalesLeadMeta
  /** Renders the lead table for the chosen employee and date range. */
  renderList: (query: ActivityQuery) => ReactNode
}

function daysAgo(days: number): string {
  const date = new Date()
  date.setDate(date.getDate() - days)
  return localDateValue(date)
}

const PRESETS = [
  { label: 'Today', from: 0, to: 0 },
  { label: 'Yesterday', from: 1, to: 1 },
  { label: 'Last 7 days', from: 6, to: 0 },
  { label: 'Last 30 days', from: 29, to: 0 },
] as const

export function SalesLeadsEmployeeActivity({ meta, renderList }: Props) {
  const isAdmin = meta.scope === 'all'
  const [departmentId, setDepartmentId] = useState('')
  const [employeeId, setEmployeeId] = useState('')
  const [from, setFrom] = useState(() => daysAgo(0))
  const [to, setTo] = useState(() => daysAgo(0))
  const rangeValid = Boolean(from && to && from <= to)

  const { data: assignees = [], isLoading: assigneesLoading } = useGetSalesLeadAssigneesQuery(
    isAdmin && departmentId ? { departmentId } : undefined,
  )
  const summary = useGetSalesLeadEmployeeActivityQuery(
    { employeeId, from, to },
    { skip: !employeeId || !rangeValid },
  )
  const data = summary.data && summary.data.employee.id === employeeId ? summary.data : undefined

  const [tableView, setTableView] = useState<TableView>('assigned')
  // Without an employee there is nothing "assigned" to show, only who worked in the range.
  const view: TableView = employeeId ? tableView : 'worked'

  const listQuery = useMemo<ActivityQuery>(
    () =>
      view === 'assigned'
        ? { assignedEmployeeId: employeeId }
        : {
            activityEmployeeId: employeeId || undefined,
            activityFrom: rangeValid ? from : undefined,
            activityTo: rangeValid ? to : undefined,
          },
    [view, employeeId, from, to, rangeValid],
  )

  const rangeLabel = from === to ? formatDate(from) : `${formatDate(from)} – ${formatDate(to)}`
  const statusChips = data
    ? SALES_LEAD_STATUS_ORDER.filter((status) => data.assigned.byStatus[status] > 0)
    : []

  return (
    <div className="space-y-5">
      <div className={cn(LEADS_FILTER_BAR, 'flex flex-col gap-2 lg:flex-row lg:flex-wrap lg:items-center')}>
        {isAdmin ? (
          <select
            className={LEADS_FILTER_SELECT}
            value={departmentId}
            onChange={(e) => {
              setDepartmentId(e.target.value)
              setEmployeeId('')
            }}
            aria-label="Department"
          >
            <option value="">All departments</option>
            {meta.departments.map((department) => (
              <option key={department.id} value={department.id}>
                {department.name}
              </option>
            ))}
          </select>
        ) : null}
        <select
          className={cn(LEADS_FILTER_SELECT, 'lg:min-w-[240px]')}
          value={employeeId}
          onChange={(e) => setEmployeeId(e.target.value)}
          aria-label="Employee"
          disabled={assigneesLoading}
        >
          <option value="">{assigneesLoading ? 'Loading employees…' : 'Any employee'}</option>
          {assignees.map((employee) => (
            <option key={employee.id} value={employee.id}>
              {employee.name} ({employee.employeeCode})
              {isAdmin && !departmentId && employee.department ? ` · ${employee.department.name}` : ''}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-xs font-medium text-hrms-text-secondary">
          From
          <input
            type="date"
            className={cn(LEADS_FILTER_INPUT, 'w-auto pl-3')}
            value={from}
            max={to || undefined}
            onChange={(e) => setFrom(e.target.value)}
          />
        </label>
        <label className="flex items-center gap-2 text-xs font-medium text-hrms-text-secondary">
          To
          <input
            type="date"
            className={cn(LEADS_FILTER_INPUT, 'w-auto pl-3')}
            value={to}
            min={from || undefined}
            onChange={(e) => setTo(e.target.value)}
          />
        </label>
        <div className="flex flex-wrap gap-1.5 lg:ml-auto">
          {PRESETS.map((preset) => {
            const presetFrom = daysAgo(preset.from)
            const presetTo = daysAgo(preset.to)
            const active = from === presetFrom && to === presetTo
            return (
              <Button
                key={preset.label}
                type="button"
                size="sm"
                variant={active ? 'default' : 'outline'}
                className="h-8 px-3 text-xs"
                onClick={() => {
                  setFrom(presetFrom)
                  setTo(presetTo)
                }}
              >
                {preset.label}
              </Button>
            )
          })}
        </div>
      </div>

      {!rangeValid ? (
        <p className={APP_BANNER_ERROR}>Pick a valid date range: “From” must be on or before “To”.</p>
      ) : null}

      <section className={OVERVIEW_CARD}>
        <header className={OVERVIEW_CARD_HEADER}>
          <span className={OVERVIEW_ICON_TILE}>
            <CalendarClock className="size-4" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className={OVERVIEW_TITLE}>
              {data ? `${data.employee.name} (${data.employee.employeeCode})` : 'Employee activity'}
            </h2>
            <p className={OVERVIEW_SUBTITLE}>
              {employeeId
                ? `Work logged on ${rangeLabel} · status changes, notes, follow-ups and edits`
                : `Pick an employee to see their summary · the table shows leads anyone worked on ${rangeLabel}`}
            </p>
          </div>
          {summary.isFetching ? (
            <span className="text-xs font-medium text-hrms-text-muted">Refreshing…</span>
          ) : null}
        </header>

        {summary.isError && employeeId ? (
          <p className={cn(APP_BANNER_ERROR, 'm-4')}>
            {getApiErrorMessage(summary.error, 'Could not load employee activity.')}
          </p>
        ) : employeeId && rangeValid ? (
          <div className="space-y-4 p-4">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
              <Tile label="Leads worked" value={data?.leadsWorked} accent />
              <Tile label="Status changes" value={data?.activities.statusChanges} />
              <Tile label="Calls / notes (no status change)" value={data?.activities.notes} />
              <Tile label="Follow-ups scheduled" value={data?.activities.followUpsScheduled} />
              <Tile label="Detail edits" value={data?.activities.detailUpdates} />
            </div>
            <div>
              <p className="mb-2 text-xs font-medium text-hrms-text-muted">
                Currently assigned leads by status ·{' '}
                <button
                  type="button"
                  className="font-semibold text-hrms-navy underline-offset-2 hover:underline"
                  onClick={() => setTableView('assigned')}
                >
                  {data ? data.assigned.total.toLocaleString('en-IN') : '—'} total
                </button>
              </p>
              {data && statusChips.length === 0 ? (
                <p className="text-sm text-hrms-text-muted">No leads assigned to this employee.</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {statusChips.map((status) => {
                    const { bg, fg, label } = SALES_LEAD_STATUS_META[status]
                    return (
                      <span
                        key={status}
                        className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium"
                        style={{ backgroundColor: bg, color: fg }}
                      >
                        {label}
                        <span className="font-bold tabular-nums">{data?.assigned.byStatus[status]}</span>
                      </span>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        ) : null}
      </section>

      {employeeId ? (
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-hrms-border bg-white p-0.5 shadow-sm" role="tablist">
            {(
              [
                { id: 'assigned', label: `Assigned leads${data ? ` (${data.assigned.total})` : ''}` },
                { id: 'worked', label: `Worked on ${rangeLabel}${data ? ` (${data.leadsWorked})` : ''}` },
              ] as const
            ).map((option) => (
              <button
                key={option.id}
                type="button"
                role="tab"
                aria-selected={view === option.id}
                className={cn(
                  'rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
                  view === option.id ? 'bg-hrms-navy text-white' : 'text-hrms-text-secondary hover:bg-hrms-page',
                )}
                onClick={() => setTableView(option.id)}
              >
                {option.label}
              </button>
            ))}
          </div>
          <span className="text-xs text-hrms-text-muted">
            {view === 'assigned'
              ? 'Every lead currently assigned to this employee'
              : 'Leads this employee changed status, logged a call/note, scheduled a follow-up or edited in the date range'}
          </span>
        </div>
      ) : null}

      {view === 'assigned' || rangeValid ? renderList(listQuery) : null}
    </div>
  )
}

function Tile({ label, value, accent }: { label: string; value: number | undefined; accent?: boolean }) {
  return (
    <div
      className={cn(
        'flex h-[76px] flex-col justify-center rounded-xl border px-4',
        accent ? 'border-[#99F6E4] bg-[#F0FDFA]' : 'border-hrms-border bg-white shadow-sm',
      )}
    >
      <p className="truncate text-xs font-medium text-hrms-text-muted" title={label}>
        {label}
      </p>
      <p className="mt-1 text-2xl leading-none font-bold text-hrms-navy tabular-nums">
        {value === undefined ? '—' : value.toLocaleString('en-IN')}
      </p>
    </div>
  )
}

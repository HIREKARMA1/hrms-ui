import { RotateCcw, Users } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { APP_BANNER_ERROR } from '@/components/design/appUi'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  OVERVIEW_CARD,
  OVERVIEW_CARD_HEADER,
  OVERVIEW_ICON_TILE,
  OVERVIEW_SUBTITLE,
  OVERVIEW_TITLE,
} from '@/features/leads/components/overview/leadsOverviewUi'
import { LEADS_FILTER_BAR, LEADS_FILTER_SELECT } from '@/features/leads/components/shared/leadsUi'
import { getApiErrorMessage } from '@/services/api/errors'
import { cn } from '@/lib/utils'

import { useGetSalesLeadDashboardQuery } from '../api/salesLeadsApi'
import type { SalesLeadMeta, SalesLeadStatus, StatusCounts } from '../api/salesLeadsApi.types'
import { SALES_LEAD_STATUS_META, SALES_LEAD_STATUS_ORDER } from '../constants/salesLeadStatus'

type Props = {
  meta: SalesLeadMeta
  basePath: string
}

type MatrixRow = {
  key: string
  employeeId: string | null
  name: string
  code: string | null
  subtitle: string | null
  total: number
  byStatus: StatusCounts
  conversionRate: number | null
}

export function SalesLeadsTeamPerformance({ meta, basePath }: Props) {
  const navigate = useNavigate()
  const isAdmin = meta.scope === 'all'
  const [departmentId, setDepartmentId] = useState('')
  const [employeeFilter, setEmployeeFilter] = useState('')
  const { data, isLoading, isFetching, isError, error, refetch } = useGetSalesLeadDashboardQuery({
    departmentId: isAdmin ? departmentId || undefined : undefined,
  })

  const allRows = useMemo<MatrixRow[]>(() => {
    if (!data) return []
    const rows: MatrixRow[] = []
    if (data.totals.unassigned > 0) {
      rows.push({
        key: 'unassigned',
        employeeId: null,
        name: 'Unassigned',
        code: null,
        subtitle: null,
        total: data.totals.unassigned,
        byStatus: data.totals.unassignedByStatus,
        conversionRate: null,
      })
    }
    for (const row of data.employees) {
      rows.push({
        key: row.employee.id,
        employeeId: row.employee.id,
        name: row.employee.name,
        code: row.employee.employeeCode,
        subtitle: isAdmin && !departmentId ? (row.employee.department?.name ?? null) : row.employee.designation,
        total: row.total,
        byStatus: row.byStatus,
        conversionRate: row.conversionRate,
      })
    }
    return rows
  }, [data, isAdmin, departmentId])

  const rows = employeeFilter ? allRows.filter((row) => row.key === employeeFilter) : allRows

  /** Only statuses that have leads, so the matrix stays readable. */
  const columns = useMemo<SalesLeadStatus[]>(
    () => (data ? SALES_LEAD_STATUS_ORDER.filter((status) => data.totals.byStatus[status] > 0) : []),
    [data],
  )

  const topStatus = useMemo(() => {
    if (!data) return null
    const [status] = [...SALES_LEAD_STATUS_ORDER].sort(
      (a, b) => data.totals.byStatus[b] - data.totals.byStatus[a],
    )
    return data.totals.byStatus[status] > 0 ? status : null
  }, [data])

  const openRow = (row: MatrixRow) => {
    const params = new URLSearchParams(
      row.employeeId ? { assignedEmployeeId: row.employeeId } : { assignment: 'unassigned' },
    )
    if (isAdmin && departmentId) params.set('departmentId', departmentId)
    navigate(`${basePath}/all?${params.toString()}`)
  }

  return (
    <div className="space-y-5">
      <div className={cn(LEADS_FILTER_BAR, 'flex flex-col gap-2 sm:flex-row sm:items-center')}>
        {isAdmin ? (
          <select
            className={LEADS_FILTER_SELECT}
            value={departmentId}
            onChange={(e) => {
              setDepartmentId(e.target.value)
              setEmployeeFilter('')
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
          className={LEADS_FILTER_SELECT}
          value={employeeFilter}
          onChange={(e) => setEmployeeFilter(e.target.value)}
          aria-label="Employee"
        >
          <option value="">All employees</option>
          {data && data.totals.unassigned > 0 ? <option value="unassigned">Unassigned</option> : null}
          {(data?.employees ?? []).map((row) => (
            <option key={row.employee.id} value={row.employee.id}>
              {row.employee.name} ({row.employee.employeeCode})
            </option>
          ))}
        </select>
        <Button
          type="button"
          variant="outline"
          className="h-10 gap-2 px-4 sm:ml-auto"
          onClick={() => {
            setDepartmentId('')
            setEmployeeFilter('')
          }}
        >
          <RotateCcw className="size-3.5" aria-hidden />
          Reset
        </Button>
      </div>

      {isError ? (
        <p className={APP_BANNER_ERROR}>
          {getApiErrorMessage(error, 'Could not load team performance.')}{' '}
          <button type="button" className="underline" onClick={() => void refetch()}>
            Retry
          </button>
        </p>
      ) : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiTile label="Total leads" value={data?.totals.total} loading={isLoading} />
        <KpiTile label="Assigned" value={data?.totals.assigned} loading={isLoading} />
        <KpiTile label="Unassigned" value={data?.totals.unassigned} loading={isLoading} />
        <KpiTile
          label={topStatus ? SALES_LEAD_STATUS_META[topStatus].label : 'Top status'}
          value={topStatus && data ? data.totals.byStatus[topStatus] : 0}
          loading={isLoading}
          accent
        />
      </div>

      <section className={OVERVIEW_CARD}>
        <header className={OVERVIEW_CARD_HEADER}>
          <span className={OVERVIEW_ICON_TILE}>
            <Users className="size-4" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className={OVERVIEW_TITLE}>Employee performance</h2>
            <p className={OVERVIEW_SUBTITLE}>Statuses with counts only · click a row to open All Leads</p>
          </div>
          {isFetching && !isLoading ? (
            <span className="text-xs font-medium text-hrms-text-muted">Refreshing…</span>
          ) : null}
        </header>

        {isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-10 w-full" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-hrms-text-muted">
            No employee performance data for these filters.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-hrms-border bg-hrms-page">
                  <th className="sticky left-0 z-10 bg-hrms-page px-4 py-2.5 text-left text-xs font-semibold text-hrms-text-secondary">
                    Employee
                  </th>
                  <th className="px-2 py-2.5 text-center text-xs font-semibold text-hrms-text-secondary">Total</th>
                  {columns.map((status) => (
                    <th
                      key={status}
                      className="max-w-[7rem] px-2 py-2.5 text-center text-xs font-semibold text-hrms-text-secondary"
                    >
                      <span className="line-clamp-2 leading-tight">{SALES_LEAD_STATUS_META[status].label}</span>
                    </th>
                  ))}
                  <th className="px-4 py-2.5 text-center text-xs font-semibold text-hrms-text-secondary">Conv. %</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr
                    key={row.key}
                    className="cursor-pointer border-b border-hrms-border/50 transition-colors last:border-0 hover:bg-hrms-row-hover"
                    onClick={() => openRow(row)}
                  >
                    <td className="sticky left-0 z-10 bg-white px-4 py-2.5 whitespace-nowrap">
                      <span className="font-medium text-hrms-navy">{row.name}</span>
                      {row.code ? <span className="ml-1.5 text-xs text-hrms-text-muted">({row.code})</span> : null}
                      {row.subtitle ? <span className="block text-xs text-hrms-text-muted">{row.subtitle}</span> : null}
                    </td>
                    <td className="px-2 py-2.5 text-center text-sm font-semibold text-hrms-navy tabular-nums">
                      {row.total}
                    </td>
                    {columns.map((status) => {
                      const count = row.byStatus[status]
                      const { bg, fg } = SALES_LEAD_STATUS_META[status]
                      return (
                        <td key={status} className="px-2 py-2.5 text-center tabular-nums">
                          {count > 0 ? (
                            <span
                              className="inline-flex h-6 min-w-[1.75rem] items-center justify-center rounded-md px-1.5 text-xs font-semibold"
                              style={{ backgroundColor: bg, color: fg }}
                            >
                              {count}
                            </span>
                          ) : (
                            <span className="text-xs text-hrms-text-muted/50">—</span>
                          )}
                        </td>
                      )
                    })}
                    <td className="px-4 py-2.5 text-center text-xs text-hrms-text-secondary tabular-nums">
                      {row.conversionRate === null || row.total === 0 ? '—' : `${row.conversionRate}%`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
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
  value: number | undefined
  loading?: boolean
  accent?: boolean
}) {
  return (
    <div
      className={cn(
        'flex h-[88px] flex-col justify-center rounded-xl border px-4',
        accent ? 'border-[#99F6E4] bg-[#F0FDFA]' : 'border-hrms-border bg-white shadow-sm',
      )}
    >
      <p className="truncate text-xs font-medium text-hrms-text-muted" title={label}>
        {label}
      </p>
      <p className="mt-1 text-2xl leading-none font-bold text-hrms-navy tabular-nums">
        {loading ? '—' : (value ?? 0).toLocaleString('en-IN')}
      </p>
    </div>
  )
}

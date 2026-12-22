import {
  AlarmClock,
  CalendarCheck,
  CircleDot,
  Inbox,
  Layers,
  Trophy,
  type LucideIcon,
} from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import { Skeleton } from '@/components/ui/skeleton'
import { APP_BANNER_ERROR, APP_CHART_TOOLTIP, APP_COLORS } from '@/components/design/appUi'
import {
  OVERVIEW_CARD,
  OVERVIEW_CARD_BODY,
  OVERVIEW_CARD_HEADER,
  OVERVIEW_ICON_TILE,
  OVERVIEW_ICON_TILE_AMBER,
  OVERVIEW_SUBTITLE,
  OVERVIEW_TITLE,
} from '@/features/leads/components/overview/leadsOverviewUi'
import {
  LEADS_FILTER_BAR,
  LEADS_FILTER_SELECT,
  LEADS_TABLE_THEAD,
} from '@/features/leads/components/shared/leadsUi'
import { getApiErrorMessage } from '@/services/api/errors'
import { cn } from '@/lib/utils'

import { useGetSalesLeadDashboardQuery } from '../api/salesLeadsApi'
import type { SalesLeadMeta, StatusCounts } from '../api/salesLeadsApi.types'
import {
  CONVERTED_SALES_LEAD_STATUS,
  LOST_SALES_LEAD_STATUSES,
  SALES_LEAD_ACTIVITY_LABEL,
  SALES_LEAD_STATUS_META,
  SALES_LEAD_STATUS_ORDER,
} from '../constants/salesLeadStatus'
import { formatDate, formatRelative, localDateValue } from '../utils/salesLeadFormat'
import { SalesLeadFollowUp, SalesLeadStatusBadge } from './SalesLeadStatusBadge'

type Props = {
  meta: SalesLeadMeta
  basePath: string
  onOpenLead: (id: string) => void
}

const RANGE_OPTIONS = [
  { days: 7, label: 'Last 7 days' },
  { days: 30, label: 'Last 30 days' },
  { days: 90, label: 'Last 90 days' },
] as const

function rangeFor(days: number) {
  const to = new Date()
  const from = new Date(to.getTime() - (days - 1) * 86_400_000)
  return { fromDate: localDateValue(from), toDate: localDateValue(to) }
}

export function SalesLeadsDashboard({ meta, basePath, onOpenLead }: Props) {
  const isAdmin = meta.scope === 'all'
  const [days, setDays] = useState<number>(30)
  const [departmentId, setDepartmentId] = useState('')
  const range = useMemo(() => rangeFor(days), [days])
  const { data, isLoading, isFetching, isError, error } = useGetSalesLeadDashboardQuery({
    ...range,
    departmentId: isAdmin ? departmentId || undefined : undefined,
  })

  const listLink = (query: Record<string, string>) => {
    const params = new URLSearchParams(query)
    if (isAdmin && departmentId) params.set('departmentId', departmentId)
    return `${basePath}/all?${params.toString()}`
  }

  const scopeLabel = isAdmin
    ? departmentId
      ? (meta.departments.find((d) => d.id === departmentId)?.name ?? 'Department')
      : 'All departments'
    : (meta.departments[0]?.name ?? 'Your department')

  return (
    <div className="space-y-5">
      <div className={cn(LEADS_FILTER_BAR, 'flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between')}>
        <p className="text-sm text-hrms-text-secondary">
          <span className="font-semibold text-hrms-navy">{scopeLabel}</span>
          {data ? ` · activity from ${formatDate(data.range.fromDate)} to ${formatDate(data.range.toDate)}` : ''}
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          {isAdmin ? (
            <select
              className={LEADS_FILTER_SELECT}
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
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
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            aria-label="Date range"
          >
            {RANGE_OPTIONS.map((option) => (
              <option key={option.days} value={option.days}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {isError ? <p className={APP_BANNER_ERROR}>{getApiErrorMessage(error, 'Could not load the dashboard.')}</p> : null}

      {isLoading || !data ? (
        isError ? null : (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
              {Array.from({ length: 6 }).map((_, index) => (
                <Skeleton key={index} className="h-24 rounded-2xl" />
              ))}
            </div>
            <Skeleton className="h-72 rounded-2xl" />
            <Skeleton className="h-64 rounded-2xl" />
          </div>
        )
      ) : (
        <div className={cn('space-y-5', isFetching && 'opacity-80 transition-opacity')}>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            <Kpi icon={Layers} label="Total leads" value={data.totals.total} to={listLink({})} />
            <Kpi
              icon={Inbox}
              label="Unassigned"
              value={data.totals.unassigned}
              hint={`${data.totals.assigned} assigned`}
              to={listLink({ assignment: 'unassigned' })}
              tone={data.totals.unassigned > 0 ? 'amber' : undefined}
            />
            <Kpi
              icon={CircleDot}
              label="Interested"
              value={data.totals.byStatus.INTERESTED}
              hint={`${data.totals.open} open in total`}
              to={listLink({ status: 'INTERESTED' })}
            />
            <Kpi
              icon={Trophy}
              label="Money received"
              value={data.totals.byStatus[CONVERTED_SALES_LEAD_STATUS]}
              hint={`${data.totals.conversionRate}% conversion`}
              to={listLink({ status: CONVERTED_SALES_LEAD_STATUS })}
            />
            <Kpi
              icon={CalendarCheck}
              label="Follow-ups today"
              value={data.totals.followUpsToday}
              hint={`${data.totals.followUpsUpcoming} upcoming`}
              to={listLink({ followUp: 'today', open: '1' })}
            />
            <Kpi
              icon={AlarmClock}
              label="Overdue follow-ups"
              value={data.totals.followUpsOverdue}
              hint={`Closed without sale: ${LOST_SALES_LEAD_STATUSES.reduce((acc, status) => acc + data.totals.byStatus[status], 0)}`}
              to={listLink({ followUp: 'overdue', open: '1' })}
              tone={data.totals.followUpsOverdue > 0 ? 'amber' : undefined}
            />
          </div>

          <div className="grid gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <Card title="Activity trend" subtitle={`${data.totals.createdInRange} created · ${data.totals.activitiesInRange} activities · ${data.totals.convertedInRange} converted in range`}>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.trend.map((row) => ({ ...row, label: formatDate(row.date).slice(0, 6) }))}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={APP_COLORS.border} />
                    <XAxis dataKey="label" tick={{ fill: APP_COLORS.textSecondary, fontSize: 11 }} minTickGap={16} />
                    <YAxis allowDecimals={false} tick={{ fill: APP_COLORS.textSecondary, fontSize: 11 }} width={32} />
                    <Tooltip contentStyle={APP_CHART_TOOLTIP} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Area type="monotone" dataKey="activities" name="Activities" stroke={APP_COLORS.navy} fill={APP_COLORS.navy} fillOpacity={0.08} strokeWidth={2} />
                    <Area type="monotone" dataKey="created" name="Created" stroke={APP_COLORS.lightTeal} fill={APP_COLORS.lightTeal} fillOpacity={0.15} strokeWidth={2} />
                    <Area type="monotone" dataKey="converted" name="Converted" stroke={APP_COLORS.primary} fill={APP_COLORS.primary} fillOpacity={0.2} strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card title="Pipeline by status" subtitle={`${data.totals.total} leads`}>
              <StatusBreakdown counts={data.totals.byStatus} total={data.totals.total} linkFor={(status) => listLink({ status })} />
            </Card>
          </div>

          <Card title="Employee performance" subtitle="Current workload and activity in the selected range" bodyClassName="p-0">
            {data.employees.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-hrms-text-secondary">No employees with leads yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[980px] text-left text-sm">
                  <thead className={LEADS_TABLE_THEAD}>
                    <tr>
                      <th className="px-4 py-2.5 font-medium">Employee</th>
                      <th className="px-3 py-2.5 text-right font-medium">Assigned</th>
                      <th className="px-3 py-2.5 text-right font-medium">Open</th>
                      <th className="px-3 py-2.5 font-medium">Status mix</th>
                      <th className="px-3 py-2.5 text-right font-medium">Converted</th>
                      <th className="px-3 py-2.5 text-right font-medium">Lost</th>
                      <th className="px-3 py-2.5 text-right font-medium">Conv. %</th>
                      <th className="px-3 py-2.5 text-right font-medium">Due today</th>
                      <th className="px-3 py-2.5 text-right font-medium">Overdue</th>
                      <th className="px-3 py-2.5 text-right font-medium">Activities</th>
                      <th className="px-4 py-2.5 font-medium">Last activity</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.employees.map((row) => (
                      <tr key={row.employee.id} className="border-b border-hrms-border/40 last:border-0 hover:bg-hrms-row-hover">
                        <td className="px-4 py-2.5">
                          <Link
                            to={listLink({ assignedEmployeeId: row.employee.id })}
                            className="font-medium text-hrms-navy hover:text-hrms-primary hover:underline"
                          >
                            {row.employee.name}
                          </Link>
                          <p className="text-xs text-hrms-text-muted">
                            {[row.employee.employeeCode, isAdmin && !departmentId ? row.employee.department?.name : row.employee.designation]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                        </td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{row.total}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{row.open}</td>
                        <td className="px-3 py-2.5">
                          <StatusBar counts={row.byStatus} total={row.total} />
                        </td>
                        <td className="px-3 py-2.5 text-right font-medium text-emerald-700 tabular-nums">{row.converted}</td>
                        <td className="px-3 py-2.5 text-right text-hrms-text-secondary tabular-nums">{row.lost}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{row.conversionRate}%</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{row.followUpsToday}</td>
                        <td className={cn('px-3 py-2.5 text-right tabular-nums', row.followUpsOverdue > 0 && 'font-semibold text-rose-600')}>
                          {row.followUpsOverdue}
                        </td>
                        <td className="px-3 py-2.5 text-right tabular-nums" title={`${row.conversionsInRange} conversions in range`}>
                          {row.activitiesInRange}
                        </td>
                        <td className="px-4 py-2.5 text-xs whitespace-nowrap text-hrms-text-secondary">
                          {formatRelative(row.lastActivityAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          {data.departments.length ? (
            <Card title="Department summary" subtitle="Organisation-wide lead distribution" bodyClassName="p-0">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead className={LEADS_TABLE_THEAD}>
                    <tr>
                      <th className="px-4 py-2.5 font-medium">Department</th>
                      <th className="px-3 py-2.5 text-right font-medium">Total</th>
                      <th className="px-3 py-2.5 text-right font-medium">Assigned</th>
                      <th className="px-3 py-2.5 text-right font-medium">Unassigned</th>
                      <th className="px-3 py-2.5 font-medium">Status mix</th>
                      <th className="px-3 py-2.5 text-right font-medium">Converted</th>
                      <th className="px-4 py-2.5 text-right font-medium">Conv. %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.departments.map((row) => (
                      <tr key={row.department?.id ?? 'none'} className="border-b border-hrms-border/40 last:border-0 hover:bg-hrms-row-hover">
                        <td className="px-4 py-2.5 font-medium text-hrms-navy">
                          {row.department ? (
                            <button
                              type="button"
                              className="hover:text-hrms-primary hover:underline"
                              onClick={() => setDepartmentId(row.department?.id ?? '')}
                            >
                              {row.department.name}
                            </button>
                          ) : (
                            <span className="text-hrms-text-secondary">Organisation pool</span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{row.total}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{row.assigned}</td>
                        <td className={cn('px-3 py-2.5 text-right tabular-nums', row.unassigned > 0 && 'text-amber-700')}>
                          {row.unassigned}
                        </td>
                        <td className="px-3 py-2.5">
                          <StatusBar counts={row.byStatus} total={row.total} />
                        </td>
                        <td className="px-3 py-2.5 text-right text-emerald-700 tabular-nums">{row.converted}</td>
                        <td className="px-4 py-2.5 text-right tabular-nums">{row.conversionRate}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          ) : null}

          <div className="grid gap-5 lg:grid-cols-2">
            <Card title="Follow-up queue" subtitle="Due today and overdue (open leads)" icon={AlarmClock} amber>
              {data.followUpQueue.length === 0 ? (
                <p className="text-sm text-hrms-text-secondary">Nothing due. Nice work.</p>
              ) : (
                <ul className="divide-y divide-hrms-border/60">
                  {data.followUpQueue.map((lead) => (
                    <li key={lead.id}>
                      <button
                        type="button"
                        onClick={() => onOpenLead(lead.id)}
                        className="flex w-full items-center justify-between gap-3 py-2.5 text-left hover:bg-hrms-row-hover"
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium text-hrms-navy">{lead.fullName}</span>
                          <span className="block truncate text-xs text-hrms-text-secondary">
                            {lead.assignedEmployee?.name ?? 'Unassigned'} · {lead.phone ?? lead.email}
                          </span>
                        </span>
                        <span className="flex shrink-0 flex-col items-end gap-1">
                          <SalesLeadStatusBadge status={lead.status} />
                          <SalesLeadFollowUp value={lead.nextFollowUpAt} />
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card title="Recent activity" subtitle="Latest updates across your leads">
              {data.recentActivities.length === 0 ? (
                <p className="text-sm text-hrms-text-secondary">No activity yet.</p>
              ) : (
                <ul className="divide-y divide-hrms-border/60">
                  {data.recentActivities.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => onOpenLead(item.lead.id)}
                        className="w-full py-2.5 text-left hover:bg-hrms-row-hover"
                      >
                        <span className="flex flex-wrap items-center gap-2 text-sm">
                          <span className="font-medium text-hrms-navy">{item.lead.fullName}</span>
                          <span className="text-hrms-text-secondary">{SALES_LEAD_ACTIVITY_LABEL[item.type].toLowerCase()}</span>
                          {item.toStatus && item.type === 'STATUS_CHANGED' ? (
                            <SalesLeadStatusBadge status={item.toStatus} />
                          ) : null}
                        </span>
                        {item.note ? (
                          <span className="mt-0.5 block truncate text-xs text-hrms-text-secondary">{item.note}</span>
                        ) : null}
                        <span className="mt-0.5 block text-xs text-hrms-text-muted">
                          {item.actor.name} · {formatRelative(item.createdAt)}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </div>
      )}
    </div>
  )
}

function Card({
  title,
  subtitle,
  icon: Icon,
  amber,
  bodyClassName,
  children,
}: {
  title: string
  subtitle?: string
  icon?: LucideIcon
  amber?: boolean
  bodyClassName?: string
  children: ReactNode
}) {
  return (
    <section className={OVERVIEW_CARD}>
      <header className={OVERVIEW_CARD_HEADER}>
        {Icon ? (
          <span className={amber ? OVERVIEW_ICON_TILE_AMBER : OVERVIEW_ICON_TILE}>
            <Icon className="size-4" aria-hidden />
          </span>
        ) : null}
        <div className="min-w-0">
          <h2 className={OVERVIEW_TITLE}>{title}</h2>
          {subtitle ? <p className={OVERVIEW_SUBTITLE}>{subtitle}</p> : null}
        </div>
      </header>
      <div className={cn(OVERVIEW_CARD_BODY, bodyClassName)}>{children}</div>
    </section>
  )
}

function Kpi({
  icon: Icon,
  label,
  value,
  hint,
  to,
  tone,
}: {
  icon: LucideIcon
  label: string
  value: number
  hint?: string
  to: string
  tone?: 'amber'
}) {
  return (
    <Link
      to={to}
      className="group flex flex-col gap-2 rounded-2xl border border-hrms-border bg-white p-4 shadow-[0_1px_2px_rgba(23,33,58,0.04)] transition-colors hover:border-hrms-primary/40 focus-visible:ring-2 focus-visible:ring-hrms-focus focus-visible:outline-none"
    >
      <span className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-hrms-text-secondary">{label}</span>
        <span className={tone === 'amber' ? OVERVIEW_ICON_TILE_AMBER : OVERVIEW_ICON_TILE}>
          <Icon className="size-4" aria-hidden />
        </span>
      </span>
      <span className="text-2xl font-bold text-hrms-navy tabular-nums">{value.toLocaleString('en-IN')}</span>
      {hint ? <span className="text-xs text-hrms-text-muted">{hint}</span> : null}
    </Link>
  )
}

function StatusBreakdown({
  counts,
  total,
  linkFor,
}: {
  counts: StatusCounts
  total: number
  linkFor: (status: string) => string
}) {
  const statuses = SALES_LEAD_STATUS_ORDER.filter((status) => counts[status] > 0).sort(
    (a, b) => counts[b] - counts[a],
  )
  if (!statuses.length) return <p className="text-sm text-hrms-text-secondary">No leads yet.</p>
  return (
    <ul className="max-h-80 space-y-3 overflow-y-auto pr-1">
      {statuses.map((status) => {
        const value = counts[status]
        const pct = total ? Math.round((value / total) * 100) : 0
        return (
          <li key={status}>
            <Link to={linkFor(status)} className="group block">
              <span className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 text-hrms-navy group-hover:text-hrms-primary">
                  <span
                    className="size-2 rounded-full"
                    style={{ backgroundColor: SALES_LEAD_STATUS_META[status].chart }}
                    aria-hidden
                  />
                  {SALES_LEAD_STATUS_META[status].label}
                </span>
                <span className="text-hrms-text-secondary tabular-nums">
                  {value} <span className="text-xs text-hrms-text-muted">({pct}%)</span>
                </span>
              </span>
              <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-hrms-muted-bg">
                <span
                  className="block h-full rounded-full"
                  style={{ width: `${pct}%`, backgroundColor: SALES_LEAD_STATUS_META[status].chart }}
                />
              </span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

function StatusBar({ counts, total }: { counts: StatusCounts; total: number }) {
  if (!total) return <span className="text-xs text-hrms-text-muted">—</span>
  return (
    <span
      className="flex h-2 w-36 overflow-hidden rounded-full bg-hrms-muted-bg"
      title={SALES_LEAD_STATUS_ORDER.filter((s) => counts[s])
        .map((s) => `${SALES_LEAD_STATUS_META[s].label}: ${counts[s]}`)
        .join('\n')}
    >
      {SALES_LEAD_STATUS_ORDER.map((status) =>
        counts[status] ? (
          <span
            key={status}
            className="h-full"
            style={{ width: `${(counts[status] / total) * 100}%`, backgroundColor: SALES_LEAD_STATUS_META[status].chart }}
          />
        ) : null,
      )}
    </span>
  )
}

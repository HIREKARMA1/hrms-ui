import { useMemo } from 'react'
import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts'

import {
  DashboardChartCard,
  DashboardEmptyState,
  DASH_CHART_COLORS,
} from '@/features/dashboard/components/shared'
import { cn } from '@/lib/utils'

export type SuperAdminDonutChartRow = {
  name: string
  value: number
}

type DonutSlice = SuperAdminDonutChartRow & {
  color: string
  percent: number
}

type SuperAdminDashboardDonutChartsProps = {
  roleChart: SuperAdminDonutChartRow[]
  rolesError: boolean
  rolesErrorMessage: string
  deptChart: SuperAdminDonutChartRow[]
  byDeptError: boolean
  byDeptErrorMessage: string
  className?: string
  chartHeightClass?: string
}

function countLabel(count: number, singular: string, plural: string): string {
  return count === 1 ? `1 ${singular}` : `${count} ${plural}`
}

function buildSlices(data: SuperAdminDonutChartRow[]): { slices: DonutSlice[]; total: number } {
  const total = data.reduce((sum, row) => sum + row.value, 0)
  const slices = data.map((row, index) => ({
    ...row,
    color: DASH_CHART_COLORS[index % DASH_CHART_COLORS.length],
    percent: total > 0 ? Math.round((row.value / total) * 100) : 0,
  }))
  return { slices, total }
}

function DonutChartBody({
  data,
  chartHeightClass = 'h-44',
  centerLabel,
  entitySingular,
  entityPlural,
  groupSingular,
  groupPlural,
}: {
  data: SuperAdminDonutChartRow[]
  chartHeightClass?: string
  centerLabel: string
  entitySingular: string
  entityPlural: string
  groupSingular: string
  groupPlural: string
}) {
  const { slices, total } = useMemo(() => buildSlices(data), [data])
  const segmentCount = slices.filter((row) => row.value > 0).length
  const summary = `${centerLabel}: ${total} ${total === 1 ? entitySingular : entityPlural} across ${segmentCount} ${segmentCount === 1 ? groupSingular : groupPlural}`

  return (
    <div className="flex flex-col gap-4" aria-label={summary}>
      <div className={cn('relative mx-auto w-full max-w-[220px]', chartHeightClass)}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={slices}
              dataKey="value"
              nameKey="name"
              innerRadius="58%"
              outerRadius="88%"
              isAnimationActive={false}
              stroke="var(--color-hrms-page, #fff)"
              strokeWidth={2}
            >
              {slices.map((slice) => (
                <Cell key={slice.name} fill={slice.color} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-2 text-center">
          <span className="text-[11px] font-medium text-hrms-text-secondary">{centerLabel}</span>
          <span className="text-2xl font-bold tabular-nums text-hrms-navy">{total}</span>
          <span className="text-[11px] text-hrms-text-secondary">
            {segmentCount} {segmentCount === 1 ? groupSingular : groupPlural}
          </span>
        </div>
      </div>

      <ul className="max-h-48 space-y-2.5 overflow-y-auto pr-1 sm:max-h-none">
        {slices.map((slice) => (
          <li key={slice.name} className="flex items-center justify-between gap-2 text-[13px]">
            <div className="flex min-w-0 items-center gap-2">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-sm"
                style={{ backgroundColor: slice.color }}
                aria-hidden
              />
              <span className="truncate font-semibold text-hrms-navy">{slice.name}</span>
            </div>
            <span className="shrink-0 tabular-nums text-hrms-text-secondary">
              {countLabel(slice.value, entitySingular, entityPlural)}{' '}
              <span className="font-bold text-hrms-navy">{slice.percent}%</span>
            </span>
          </li>
        ))}
      </ul>

      <table className="sr-only">
        <caption>{summary}</caption>
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col">Count</th>
            <th scope="col">Share</th>
          </tr>
        </thead>
        <tbody>
          {slices.map((slice) => (
            <tr key={slice.name}>
              <td>{slice.name}</td>
              <td>{slice.value}</td>
              <td>{slice.percent}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function SuperAdminDashboardDonutCharts({
  roleChart,
  rolesError,
  rolesErrorMessage,
  deptChart,
  byDeptError,
  byDeptErrorMessage,
  className,
  chartHeightClass,
}: SuperAdminDashboardDonutChartsProps) {
  return (
    <div className={cn('grid gap-4 xl:grid-cols-2', className)}>
      <DashboardChartCard title="User Distribution by Role" description="Users per role.">
        {rolesError ? (
          <DashboardEmptyState title="Roles unavailable" description={rolesErrorMessage} />
        ) : roleChart.length === 0 ? (
          <DashboardEmptyState
            title="No role user counts yet"
            description="Assign roles to users to see distribution here."
          />
        ) : (
          <DonutChartBody
            data={roleChart}
            chartHeightClass={chartHeightClass ?? 'h-44'}
            centerLabel="Total users"
            entitySingular="user"
            entityPlural="users"
            groupSingular="role"
            groupPlural="roles"
          />
        )}
      </DashboardChartCard>

      <DashboardChartCard title="Organization Overview" description="Employees by department.">
        {byDeptError ? (
          <DashboardEmptyState
            title="Department distribution unavailable"
            description={byDeptErrorMessage}
          />
        ) : deptChart.length === 0 ? (
          <DashboardEmptyState
            title="No department distribution yet"
            description="Add employees to departments to populate this chart."
          />
        ) : (
          <DonutChartBody
            data={deptChart}
            chartHeightClass={chartHeightClass ?? 'h-44'}
            centerLabel="Total employees"
            entitySingular="employee"
            entityPlural="employees"
            groupSingular="department"
            groupPlural="departments"
          />
        )}
      </DashboardChartCard>
    </div>
  )
}
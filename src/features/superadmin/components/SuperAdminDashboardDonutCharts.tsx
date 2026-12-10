import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts'

import {
  DashboardChartCard,
  DashboardEmptyState,
  DASH_CHART_COLORS,
  DASH_CHART_TOOLTIP,
} from '@/features/dashboard/components/shared'
import { cn } from '@/lib/utils'

export type SuperAdminDonutChartRow = {
  name: string
  value: number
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

function DonutChartBody({
  data,
  chartHeightClass = 'h-72',
}: {
  data: SuperAdminDonutChartRow[]
  chartHeightClass?: string
}) {
  return (
    <div className={cn('w-full min-w-0', chartHeightClass)}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90}>
            {data.map((_, index) => (
              <Cell key={index} fill={DASH_CHART_COLORS[index % DASH_CHART_COLORS.length]} />
            ))}
          </Pie>
          <Tooltip contentStyle={DASH_CHART_TOOLTIP} />
        </PieChart>
      </ResponsiveContainer>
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
          <DonutChartBody data={roleChart} chartHeightClass={chartHeightClass} />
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
          <DonutChartBody data={deptChart} chartHeightClass={chartHeightClass} />
        )}
      </DashboardChartCard>
    </div>
  )
}
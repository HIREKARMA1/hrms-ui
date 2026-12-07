/**
 * Manager dashboard department pie — live GET /dashboard/employees/by-department.
 */

import { useMemo } from 'react'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useGetEmployeesByDepartmentQuery } from '@/features/employees/api/employeeDashboardApi'
import { DEPARTMENT_CHART_COLORS } from '@/features/employees/utils/dashboardDateRange'
import { getApiErrorMessage } from '@/services/api/errors'

export function EmployeeDistribution() {
  const { data, isLoading, isError, error } = useGetEmployeesByDepartmentQuery({})

  const chartData = useMemo(() => {
    const total = data?.totalEmployees ?? 0
    return (data?.items ?? []).map((item, index) => ({
      name: item.departmentName,
      value: item.employeeCount,
      percentage: total > 0 ? Math.round((item.employeeCount / total) * 100) : 0,
      color: DEPARTMENT_CHART_COLORS[index % DEPARTMENT_CHART_COLORS.length],
    }))
  }, [data])

  const totalEmployees = data?.totalEmployees ?? 0

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Employee Distribution</CardTitle>
        <CardDescription>Department-wise headcount overview</CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-52 w-full rounded-xl" />
        ) : isError ? (
          <p className="text-sm text-rose-700">
            {getApiErrorMessage(error, 'Could not load department distribution.')}
          </p>
        ) : chartData.length === 0 ? (
          <p className="text-sm text-slate-500">No department data available.</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-[1fr_1.1fr] md:items-center">
            <div className="mx-auto h-52 w-full max-w-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={3}
                  >
                    {chartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} stroke="none" />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      borderRadius: 12,
                      border: '1px solid #e2e8f0',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <ul className="space-y-3">
              {chartData.map((item) => (
                <li
                  key={item.name}
                  className="flex items-center justify-between gap-3 text-sm"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="truncate text-slate-600">{item.name}</span>
                  </div>
                  <span className="font-semibold text-slate-900">
                    {item.value}
                    <span className="ml-1 text-xs font-medium text-slate-400">
                      (
                      {totalEmployees > 0
                        ? Math.round((item.value / totalEmployees) * 100)
                        : item.percentage}
                      %)
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

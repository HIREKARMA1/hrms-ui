/**
 * Manager dashboard attendance chart — live GET /dashboard/analytics/attendance.
 */

import { useMemo } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useGetAttendanceAnalyticsQuery } from '@/features/employees/api/employeeDashboardApi'
import {
  dashboardPeriodRange,
  formatDashboardAxisLabel,
  formatDashboardDate,
} from '@/features/employees/utils/dashboardDateRange'
import { getApiErrorMessage } from '@/services/api/errors'

export function AttendanceOverview() {
  const range = useMemo(() => dashboardPeriodRange('this-month'), [])
  const { data, isLoading, isError, error, isFetching } =
    useGetAttendanceAnalyticsQuery(range)

  const chartData = useMemo(
    () =>
      (data?.series ?? []).map((point) => {
        const total = Math.max(
          1,
          point.present + point.absent + point.onLeave + point.late,
        )
        return {
          label: formatDashboardAxisLabel(point.date),
          present: Math.round((point.present / total) * 100),
          absent: Math.round((point.absent / total) * 100),
        }
      }),
    [data?.series],
  )

  const presentAverage =
    data?.summary.attendancePercentage != null
      ? Math.round(data.summary.attendancePercentage)
      : chartData.length > 0
        ? Math.round(
            chartData.reduce((sum, point) => sum + point.present, 0) / chartData.length,
          )
        : null

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div>
          <CardTitle>Attendance Overview</CardTitle>
          <CardDescription>
            {formatDashboardDate(range.startDate)} – {formatDashboardDate(range.endDate)}
          </CardDescription>
        </div>
        <div className="rounded-xl bg-brand-50 px-3 py-2 text-right">
          <p className="text-xs font-medium text-brand-600">Present</p>
          <p className="text-lg font-bold text-brand-700">
            {isLoading || isFetching ? '…' : presentAverage != null ? `${presentAverage}%` : '—'}
          </p>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-64 w-full rounded-xl" />
        ) : isError ? (
          <p className="text-sm text-rose-700">
            {getApiErrorMessage(error, 'Could not load attendance analytics.')}
          </p>
        ) : chartData.length === 0 ? (
          <p className="text-sm text-slate-500">No attendance data for this period.</p>
        ) : (
          <div className="h-64 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} barGap={6}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748b', fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748b', fontSize: 12 }}
                  domain={[0, 100]}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(15, 118, 110, 0.06)' }}
                  contentStyle={{
                    borderRadius: 12,
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 8px 20px rgba(15, 23, 42, 0.08)',
                  }}
                />
                <Bar
                  dataKey="present"
                  name="Present %"
                  fill="#0F766E"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={28}
                />
                <Bar
                  dataKey="absent"
                  name="Absent %"
                  fill="#99F6E4"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={28}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

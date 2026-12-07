/**
 * Manager dashboard recent leaves — live GET /leaves.
 */

import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useListLeavesQuery } from '@/features/leave/api/leaveApi'
import { formatDashboardDate } from '@/features/employees/utils/dashboardDateRange'
import { getApiErrorMessage } from '@/services/api/errors'

const statusVariant = {
  Approved: 'success',
  Pending: 'warning',
  Rejected: 'danger',
  Cancelled: 'secondary',
} as const

function durationLabel(fromDate: string, toDate: string, days: number): string {
  if (fromDate === toDate) {
    return `${formatDashboardDate(fromDate)} · ${days} day${days === 1 ? '' : 's'}`
  }
  return `${formatDashboardDate(fromDate)} – ${formatDashboardDate(toDate)} · ${days} day${days === 1 ? '' : 's'}`
}

export function RecentLeaveRequests() {
  const { data, isLoading, isError, error } = useListLeavesQuery({
    page: 1,
    limit: 8,
  })

  const rows = data?.items ?? []

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Recent Leave Requests</CardTitle>
        <CardDescription>Latest leave applications across teams</CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-48 w-full rounded-xl" />
        ) : isError ? (
          <p className="text-sm text-rose-700">
            {getApiErrorMessage(error, 'Could not load leave requests.')}
          </p>
        ) : rows.length === 0 ? (
          <p className="text-sm text-slate-500">No leave requests found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-slate-500">
                  <th className="pb-3 pr-3 font-medium">Employee</th>
                  <th className="pb-3 pr-3 font-medium">Leave Type</th>
                  <th className="pb-3 pr-3 font-medium">Duration</th>
                  <th className="pb-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((request) => {
                  const badge =
                    statusVariant[request.status as keyof typeof statusVariant] ?? 'secondary'
                  return (
                    <tr
                      key={request.id}
                      className="border-b border-slate-50 last:border-0"
                    >
                      <td className="py-3 pr-3 font-medium text-slate-900">
                        {request.employeeName?.trim() || request.employeeId}
                      </td>
                      <td className="py-3 pr-3 text-slate-600">{request.leaveTypeCode}</td>
                      <td className="py-3 pr-3 text-slate-600">
                        {durationLabel(request.fromDate, request.toDate, request.days)}
                      </td>
                      <td className="py-3">
                        <Badge variant={badge}>{request.status}</Badge>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

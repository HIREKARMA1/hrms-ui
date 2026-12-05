/**
 * HR Admin dashboard — Premium Teal & Navy, live /dashboard and recruitment APIs.
 */
import {
  Building2,
  Briefcase,
  CalendarDays,
  ClipboardList,
  UserPlus,
  Users,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import { Button } from '@/components/ui/button'
import { AdminMobileHome } from '@/features/admin/components/mobile/AdminMobileHome'
import { useAuthenticatedUser } from '@/features/auth/hooks/useAuthenticatedUser'
import { getUserDisplayName } from '@/features/auth/utils/authUser'
import { useOwnEmployeeProfile } from '@/features/employees/hooks/useOwnEmployeeProfile'
import { cn } from '@/lib/utils'
import { useGetDashboardSummaryQuery } from '@/features/dashboard/api/dashboardApi'
import { useGetPayrollDashboardQuery } from '@/features/payroll/api/payrollApi'
import { useOptionalFeatureAccess } from '@/features/rbac/hooks/useFeatureAccess'
import {
  DashboardChartCard,
  DashboardEmptyState,
  DashboardStatCard,
  DashboardStatSkeletonGrid,
  DASH_CHART_COLORS,
  DASH_CHART_TOOLTIP,
  DASH_SHELL,
  OverviewMetricTile,
  QuickActionCard,
  WelcomeSection,
} from '@/features/dashboard/components/shared'
import {
  attendanceOverviewStatPath,
  employeeOverviewStatPath,
  workforceExtendedStatPath,
} from '@/features/employees/utils/employeeOverviewStatLinks'
import { dashboardPeriodRange } from '@/features/employees/utils/dashboardDateRange'
import { recruitmentDashboardMiniStats } from '@/features/recruitment/utils/recruitmentOverviewStatLinks'

const HR_ADMIN_BASE = '/hradmin' as const
import { useShouldFetchDashboardSummary } from '@/features/dashboard/hooks/useShouldFetchDashboardSummary'
import {
  useGetAttendanceAnalyticsQuery,
  useGetEmployeesByDepartmentQuery,
  useGetLateArrivalsTodayQuery,
  useGetLeaveAnalyticsQuery,
  useGetNewJoinersQuery,
  useGetOnLeaveTodayQuery,
  useGetPresentTodayQuery,
  useGetAbsentTodayQuery,
  useGetUpcomingAnniversariesQuery,
  useGetUpcomingBirthdaysQuery,
} from '@/features/employees/api/employeeDashboardApi'
import { useGetDashboardOverviewQuery } from '@/features/recruitment/api/analyticsApi'
import { getApiErrorMessage } from '@/services/api/errors'

export function AdminDashboardPage() {
  const { user } = useAuthenticatedUser()
  const profile = useOwnEmployeeProfile()
  const profileName = [
    profile.record?.profile.firstName?.trim(),
    profile.record?.profile.lastName?.trim(),
  ]
    .filter(Boolean)
    .join(' ')
  const displayName =
    profileName || (user ? getUserDisplayName(user) : 'HR Admin')
  const shouldFetchSummary = useShouldFetchDashboardSummary()
  // Month-to-date only — attendance/leave analytics reject future endDates.
  const range = dashboardPeriodRange('this-month')

  const summary = useGetDashboardSummaryQuery(undefined, { skip: !shouldFetchSummary })
  const present = useGetPresentTodayQuery({ page: 1, limit: 1 })
  const absent = useGetAbsentTodayQuery({ page: 1, limit: 1 })
  const onLeave = useGetOnLeaveTodayQuery({ page: 1, limit: 1 })
  const late = useGetLateArrivalsTodayQuery({ page: 1, limit: 1 })
  const joiners = useGetNewJoinersQuery({ page: 1, limit: 5 })
  const byDept = useGetEmployeesByDepartmentQuery({})
  const attendanceAnalytics = useGetAttendanceAnalyticsQuery(range)
  const leaveAnalytics = useGetLeaveAnalyticsQuery(range)
  const birthdays = useGetUpcomingBirthdaysQuery({ page: 1, limit: 5, days: 30 })
  const anniversaries = useGetUpcomingAnniversariesQuery({ page: 1, limit: 5, days: 30 })
  const recruitment = useGetDashboardOverviewQuery()

  const s = summary.data
  const statsLoading = shouldFetchSummary && summary.isLoading

  const deptChart =
    byDept.data?.items
      ?.filter((d) => d.employeeCount > 0)
      .map((d) => ({
        name: d.departmentName || 'Unassigned',
        value: d.employeeCount,
      })) ?? []

  const attendanceSeries =
    attendanceAnalytics.data?.series?.slice(-14).map((point) => ({
      label: point.date.slice(5),
      present: point.present,
      absent: point.absent,
      late: point.late,
    })) ?? []

  return (
    <>
      <div className="lg:hidden">
        <AdminMobileHome prefix={HR_ADMIN_BASE} variant="hr" />
      </div>

      <div className={cn(DASH_SHELL, 'hidden lg:block')}>
      <WelcomeSection
        title={`Welcome Back, ${displayName}`}
        subtitle="Here's what's happening across your organization."
      />

      {statsLoading ? (
        <DashboardStatSkeletonGrid count={8} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <DashboardStatCard
            label="Total Employees"
            value={s?.totalEmployees ?? '—'}
            icon={Users}
            to={employeeOverviewStatPath(HR_ADMIN_BASE, 'total')}
            hint={summary.isError ? getApiErrorMessage(summary.error, 'Summary unavailable') : undefined}
          />
          <DashboardStatCard
            label="Active Employees"
            value={s?.activeEmployees ?? '—'}
            icon={Users}
            to={employeeOverviewStatPath(HR_ADMIN_BASE, 'activeInactive')}
          />
          <DashboardStatCard
            label="Inactive Employees"
            value={s?.inactiveEmployees ?? '—'}
            icon={Users}
            to={employeeOverviewStatPath(HR_ADMIN_BASE, 'activeInactive')}
          />
          <DashboardStatCard
            label="Present Today"
            value={present.data?.pagination.total ?? '—'}
            icon={ClipboardList}
            to={attendanceOverviewStatPath(HR_ADMIN_BASE, 'present')}
            hint={present.isError ? getApiErrorMessage(present.error, 'Unavailable') : undefined}
          />
          <DashboardStatCard
            label="Absent Today"
            value={absent.data?.pagination.total ?? '—'}
            icon={ClipboardList}
            to={attendanceOverviewStatPath(HR_ADMIN_BASE, 'absent')}
          />
          <DashboardStatCard
            label="Employees on Leave"
            value={onLeave.data?.pagination.total ?? s?.onLeaveEmployees ?? '—'}
            icon={CalendarDays}
            to={employeeOverviewStatPath(HR_ADMIN_BASE, 'onLeave')}
          />
          <DashboardStatCard
            label="Late Arrivals"
            value={late.data?.pagination.total ?? '—'}
            icon={ClipboardList}
            to={attendanceOverviewStatPath(HR_ADMIN_BASE, 'late')}
          />
          <DashboardStatCard
            label="New Joiners"
            value={joiners.data?.pagination.total ?? '—'}
            icon={UserPlus}
            to={workforceExtendedStatPath(HR_ADMIN_BASE, 'newJoiners')}
          />
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-2">
        <DashboardChartCard
          title="Attendance Analytics"
          description="Daily present, absent, and late trends for this month."
        >
          {attendanceAnalytics.isError ? (
            <DashboardEmptyState
              title="Attendance analytics unavailable"
              description={getApiErrorMessage(attendanceAnalytics.error, 'API error')}
            />
          ) : attendanceSeries.length === 0 ? (
            <DashboardEmptyState title="No attendance analytics for this period" />
          ) : (
            <div className="h-72 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={attendanceSeries}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E6EF" />
                  <XAxis dataKey="label" tick={{ fill: '#667085', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#667085', fontSize: 11 }} />
                  <Tooltip contentStyle={DASH_CHART_TOOLTIP} />
                  <Bar dataKey="present" name="Present" fill="#0F766E" radius={[4, 4, 0, 0]} maxBarSize={18} />
                  <Bar dataKey="absent" name="Absent" fill="#17213A" radius={[4, 4, 0, 0]} maxBarSize={18} />
                  <Bar dataKey="late" name="Late" fill="#14B8A6" radius={[4, 4, 0, 0]} maxBarSize={18} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </DashboardChartCard>

        <DashboardChartCard
          title="Employee Distribution"
          description="Headcount breakdown by department."
        >
          {byDept.isError ? (
            <DashboardEmptyState
              title="Department distribution unavailable"
              description={getApiErrorMessage(byDept.error, 'API error')}
            />
          ) : deptChart.length === 0 ? (
            <DashboardEmptyState title="No department distribution data" />
          ) : (
            <div className="h-72 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={deptChart} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90}>
                    {deptChart.map((_, index) => (
                      <Cell key={index} fill={DASH_CHART_COLORS[index % DASH_CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={DASH_CHART_TOOLTIP} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </DashboardChartCard>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <DashboardChartCard
          title="Leave Analytics"
          description="Request status summary for the current month."
        >
          {leaveAnalytics.isError ? (
            <DashboardEmptyState
              title="Leave analytics unavailable"
              description={getApiErrorMessage(leaveAnalytics.error, 'API error')}
            />
          ) : !leaveAnalytics.data || leaveAnalytics.data.empty ? (
            <DashboardEmptyState title="No leave analytics for this period" />
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                ['Pending', leaveAnalytics.data.summary.pending, '/hradmin/leave'],
                ['Approved', leaveAnalytics.data.summary.approved, '/hradmin/leave'],
                ['Rejected', leaveAnalytics.data.summary.rejected, '/hradmin/leave'],
                ['Total', leaveAnalytics.data.summary.totalLeaveRequests, '/hradmin/leave'],
              ].map(([label, value, to]) => (
                <OverviewMetricTile
                  key={String(label)}
                  label={String(label)}
                  value={value as number}
                  to={to as string}
                  className="bg-[#F7F8FC]"
                  valueClassName="text-[#17213A]"
                />
              ))}
            </div>
          )}
        </DashboardChartCard>

        <DashboardChartCard
          title="Recruitment Overview"
          description="Hiring pipeline summary for the current month."
        >
          {recruitment.isError ? (
            <DashboardEmptyState
              title="Recruitment overview unavailable"
              description={getApiErrorMessage(recruitment.error, 'API error')}
            />
          ) : !recruitment.data ? (
            <DashboardEmptyState title="No recruitment overview data" />
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {recruitmentDashboardMiniStats('/hradmin', recruitment.data).map((item) => (
                <OverviewMetricTile key={item.label} label={item.label} value={item.value} to={item.to} />
              ))}
            </div>
          )}
        </DashboardChartCard>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <DashboardChartCard title="Upcoming Birthdays" description="Next 30 days.">
          {birthdays.isError ? (
            <DashboardEmptyState title="Birthdays unavailable" />
          ) : !(birthdays.data?.items?.length) ? (
            <DashboardEmptyState title="No upcoming birthdays" />
          ) : (
            <ul className="space-y-2">
              {birthdays.data.items.map((row) => (
                <li key={row.employeeId} className="flex justify-between text-sm">
                  <span className="font-medium text-[#17213A]">{row.employeeName}</span>
                  <span className="text-[#667085]">{row.upcomingBirthday}</span>
                </li>
              ))}
            </ul>
          )}
        </DashboardChartCard>

        <DashboardChartCard title="Work Anniversaries" description="Next 30 days.">
          {anniversaries.isError ? (
            <DashboardEmptyState title="Anniversaries unavailable" />
          ) : !(anniversaries.data?.items?.length) ? (
            <DashboardEmptyState title="No upcoming anniversaries" />
          ) : (
            <ul className="space-y-2">
              {anniversaries.data.items.map((row) => (
                <li key={row.employeeId} className="flex justify-between text-sm">
                  <span className="font-medium text-[#17213A]">{row.employeeName}</span>
                  <span className="text-[#667085]">{row.upcomingAnniversary}</span>
                </li>
              ))}
            </ul>
          )}
        </DashboardChartCard>

        <DashboardChartCard title="New Joiners" description="Recent hires.">
          {joiners.isError ? (
            <DashboardEmptyState title="New joiners unavailable" />
          ) : !(joiners.data?.items?.length) ? (
            <DashboardEmptyState title="No new joiners listed" />
          ) : (
            <ul className="space-y-2">
              {joiners.data.items.map((row) => (
                <li key={row.employeeId} className="flex justify-between text-sm">
                  <span className="font-medium text-[#17213A]">{row.employeeName}</span>
                  <span className="text-[#667085]">{row.dateOfJoining}</span>
                </li>
              ))}
            </ul>
          )}
        </DashboardChartCard>
      </div>

      <PayrollDashboardCard />

      <div>
        <h2 className="mb-3 text-base font-semibold text-[#17213A]">Quick actions</h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <QuickActionCard title="Add Employee" icon={UserPlus} to="/hradmin/employees/add" description="Registration" />
          <QuickActionCard title="Create Job" icon={Briefcase} to="/hradmin/recruitment/jobs" description="Job postings" />
          <QuickActionCard title="Manage Departments" icon={Building2} to="/hradmin/departments" description="Organization" />
          <QuickActionCard title="Review Leave" icon={CalendarDays} to="/hradmin/leave" description="Leave management" />
          <QuickActionCard title="View Attendance" icon={ClipboardList} to="/hradmin/attendance" description="Attendance module" />
          <QuickActionCard title="Recruitment" icon={Briefcase} to="/hradmin/recruitment" description="ATS overview" />
          <QuickActionCard title="Employees" icon={Users} to="/hradmin/employees" description="Workforce" />
          <Button asChild variant="outline" className="h-auto justify-start rounded-2xl border-[#E2E6EF] p-4">
            <Link to="/hradmin/employees">Employee directory</Link>
          </Button>
        </div>
      </div>
    </div>
    </>
  )
}

function PayrollDashboardCard() {
  const { canAccess } = useOptionalFeatureAccess()
  const canPayroll = canAccess('payroll.dashboard')
  const dash = useGetPayrollDashboardQuery(undefined, { skip: !canPayroll })

  if (!canPayroll) {
    return (
      <DashboardChartCard title="Payroll Overview" description="Requires payroll dashboard access.">
        <DashboardEmptyState title="Payroll not available for this role" />
      </DashboardChartCard>
    )
  }

  if (dash.isError) {
    return (
      <DashboardChartCard title="Payroll Overview" description="Live payroll cycle status.">
        <DashboardEmptyState title="Payroll dashboard unavailable" />
      </DashboardChartCard>
    )
  }

  const data = dash.data
  const counts = data?.counts

  return (
    <DashboardChartCard
      title="Payroll Overview"
      description={
        data
          ? `Next cycle ${data.nextCycle.date} (day ${data.nextCycle.cycleDay})`
          : 'Loading payroll cycle…'
      }
    >
      {!data || dash.isLoading ? (
        <DashboardEmptyState title="Loading payroll…" />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { label: 'Salary pending', value: counts?.salaryPending ?? 0, to: '/hradmin/payroll/employees' },
            { label: 'Salary sent', value: counts?.salarySent ?? 0, to: '/hradmin/payroll/employees' },
            { label: 'EPF pending (after sent)', value: counts?.epfPendingAfterSalarySent ?? 0, to: '/hradmin/payroll' },
            { label: 'ESI pending (after sent)', value: counts?.esiPendingAfterSalarySent ?? 0, to: '/hradmin/payroll' },
            { label: 'Missing structures', value: counts?.missingStructures ?? 0, to: '/hradmin/payroll/structures' },
            { label: 'Variable awaiting approval', value: counts?.variablePendingApproval ?? 0, to: '/hradmin/payroll/variable-pay' },
          ].map((item) => (
            <OverviewMetricTile
              key={item.label}
              label={item.label}
              value={item.value}
              to={item.to}
              className="border-border-soft bg-white p-3 text-sm"
              valueClassName="text-lg font-semibold text-navy"
            />
          ))}
        </div>
      )}
    </DashboardChartCard>
  )
}

export default AdminDashboardPage

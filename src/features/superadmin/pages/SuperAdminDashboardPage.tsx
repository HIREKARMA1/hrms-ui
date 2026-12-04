/**
 * Super Admin dashboard — Premium Teal & Navy.
 * Live users/roles/departments + workforce summary + recruitment overview.
 */
import {
  Building2,
  Briefcase,
  KeyRound,
  Shield,
  Users,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts'

import { Button } from '@/components/ui/button'
import { AdminMobileHome } from '@/features/admin/components/mobile/AdminMobileHome'
import { useAuthenticatedUser } from '@/features/auth/hooks/useAuthenticatedUser'
import { getUserDisplayName } from '@/features/auth/utils/authUser'
import { useOwnEmployeeProfile } from '@/features/employees/hooks/useOwnEmployeeProfile'
import { cn } from '@/lib/utils'
import { useGetDashboardSummaryQuery } from '@/features/dashboard/api/dashboardApi'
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
import { recruitmentDashboardMiniStats } from '@/features/recruitment/utils/recruitmentOverviewStatLinks'
import { useShouldFetchDashboardSummary } from '@/features/dashboard/hooks/useShouldFetchDashboardSummary'
import { useGetEmployeesByDepartmentQuery } from '@/features/employees/api/employeeDashboardApi'
import { useListDepartmentsQuery } from '@/features/organization/api/departmentsApi'
import { useGetDashboardOverviewQuery } from '@/features/recruitment/api/analyticsApi'
import { Can } from '@/features/rbac/components/Can'
import { useListRolesQuery } from '@/features/roles/api/rolesApi'
import { useListUsersQuery } from '@/features/users/api/usersApi'
import { getApiErrorMessage } from '@/services/api/errors'

export function SuperAdminDashboardPage() {
  const { user } = useAuthenticatedUser()
  const profile = useOwnEmployeeProfile()
  const profileName = [
    profile.record?.profile.firstName?.trim(),
    profile.record?.profile.lastName?.trim(),
  ]
    .filter(Boolean)
    .join(' ')
  const displayName =
    profileName || (user ? getUserDisplayName(user) : 'Super Admin')
  const shouldFetchSummary = useShouldFetchDashboardSummary()

  const summary = useGetDashboardSummaryQuery(undefined, { skip: !shouldFetchSummary })
  const users = useListUsersQuery({ page: 1, limit: 1 })
  const activeUsersQuery = useListUsersQuery({ page: 1, limit: 1, isActive: true })
  const inactiveUsersQuery = useListUsersQuery({ page: 1, limit: 1, isActive: false })
  const roles = useListRolesQuery({ page: 1, limit: 50 })
  const departments = useListDepartmentsQuery({
    page: 1,
    limit: 1,
    sortBy: 'name',
    sortOrder: 'asc',
  })
  const byDept = useGetEmployeesByDepartmentQuery({})
  const recruitment = useGetDashboardOverviewQuery()

  const totalUsers = users.data?.pagination.total
  const activeUsersTotal = activeUsersQuery.data?.pagination.total
  const inactiveUsersTotal = inactiveUsersQuery.data?.pagination.total
  const roleItems = roles.data?.items ?? []
  const roleChart = roleItems
    .map((role) => ({
      name: role.code,
      value: role.userCount ?? 0,
    }))
    .filter((row) => row.value > 0)

  const deptChart =
    byDept.data?.items
      ?.filter((d) => d.employeeCount > 0)
      .map((d) => ({
        name: d.departmentName || 'Unassigned',
        value: d.employeeCount,
      })) ?? []

  return (
    <>
      <div className="lg:hidden">
        <AdminMobileHome prefix="/superadmin" variant="superadmin" />
      </div>

      <div className={cn(DASH_SHELL, 'hidden lg:block')}>
      <WelcomeSection
        title={`Welcome Back, ${displayName}`}
        subtitle="Monitor your HRMS organization and system-wide activities."
        trailing={
          <div className="flex flex-wrap gap-2">
            <Can>
              <Button asChild variant="outline" className="gap-2">
                <Link to="/superadmin/roles">
                  <Shield className="h-4 w-4" />
                  Manage Roles
                </Link>
              </Button>
            </Can>
            <Can>
              <Button asChild variant="outline" className="gap-2">
                <Link to="/superadmin/permissions">
                  <KeyRound className="h-4 w-4" />
                  Manage Permissions
                </Link>
              </Button>
            </Can>
            <Can>
              <Button asChild className="gap-2 bg-[#0F766E] hover:bg-[#115E59]">
                <Link to="/superadmin/users">
                  <Users className="h-4 w-4" />
                  Manage Users
                </Link>
              </Button>
            </Can>
          </div>
        }
      />

      {users.isLoading || summary.isLoading ? (
        <DashboardStatSkeletonGrid count={6} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <DashboardStatCard
            label="Total Users"
            value={totalUsers ?? '—'}
            icon={Users}
            to="/superadmin/users"
            hint={users.isError ? getApiErrorMessage(users.error, 'Users unavailable') : undefined}
          />
          <DashboardStatCard
            label="Active Users"
            value={activeUsersTotal ?? '—'}
            icon={Users}
            to="/superadmin/users?active=true"
            hint={
              activeUsersQuery.isError
                ? getApiErrorMessage(activeUsersQuery.error, 'Active count unavailable')
                : undefined
            }
          />
          <DashboardStatCard
            label="Inactive Users"
            value={inactiveUsersTotal ?? '—'}
            icon={Users}
            to="/superadmin/users?active=false"
            hint={
              inactiveUsersQuery.isError
                ? getApiErrorMessage(inactiveUsersQuery.error, 'Inactive count unavailable')
                : undefined
            }
          />
          <DashboardStatCard
            label="Total Employees"
            value={summary.data?.totalEmployees ?? '—'}
            icon={Users}
            to="/superadmin/employees"
            hint={
              summary.isError
                ? getApiErrorMessage(summary.error, 'Summary unavailable')
                : undefined
            }
          />
          <DashboardStatCard
            label="Total Departments"
            value={departments.data?.pagination.total ?? '—'}
            icon={Building2}
            to="/superadmin/departments"
          />
          <DashboardStatCard
            label="Total Roles"
            value={roles.data?.pagination?.total ?? roleItems.length ?? '—'}
            icon={Shield}
            to="/superadmin/roles"
          />
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-2">
        <DashboardChartCard
          title="User Distribution by Role"
          description="Users per role."
        >
          {roles.isError ? (
            <DashboardEmptyState
              title="Roles unavailable"
              description={getApiErrorMessage(roles.error, 'API error')}
            />
          ) : roleChart.length === 0 ? (
            <DashboardEmptyState
              title="No role user counts yet"
              description="Assign roles to users to see distribution here."
            />
          ) : (
            <div className="h-72 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={roleChart} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90}>
                    {roleChart.map((_, index) => (
                      <Cell key={index} fill={DASH_CHART_COLORS[index % DASH_CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={DASH_CHART_TOOLTIP} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </DashboardChartCard>

        <DashboardChartCard
          title="Organization Overview"
          description="Employees by department."
        >
          {byDept.isError ? (
            <DashboardEmptyState
              title="Department distribution unavailable"
              description={getApiErrorMessage(byDept.error, 'API error')}
            />
          ) : deptChart.length === 0 ? (
            <DashboardEmptyState
              title="No department distribution yet"
              description="Add employees to departments to populate this chart."
            />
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
          <DashboardEmptyState
            title="No recruitment activity this month"
            description="Published jobs and applications will appear when the analytics API returns data."
          />
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
            {recruitmentDashboardMiniStats('/superadmin', recruitment.data).map((item) => (
              <OverviewMetricTile key={item.label} label={item.label} value={item.value} to={item.to} />
            ))}
          </div>
        )}
      </DashboardChartCard>

      <div>
        <h2 className="mb-3 text-base font-semibold text-[#17213A]">Quick actions</h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <QuickActionCard title="User Management" icon={Users} to="/superadmin/users" />
          <QuickActionCard title="Role Management" icon={Shield} to="/superadmin/roles" />
          <QuickActionCard title="Permission Management" icon={KeyRound} to="/superadmin/permissions" />
          <QuickActionCard title="View Departments" icon={Building2} to="/superadmin/departments" />
          <QuickActionCard title="Recruitment Overview" icon={Briefcase} to="/superadmin/recruitment" />
          <Button asChild variant="outline" className="h-auto justify-start rounded-2xl border-[#E2E6EF] p-4">
            <Link to="/superadmin/employees">Employee overview</Link>
          </Button>
        </div>
      </div>
    </div>
    </>
  )
}

export default SuperAdminDashboardPage

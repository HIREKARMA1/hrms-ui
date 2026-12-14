/**
 * Super Admin dashboard — Premium Teal & Navy.
 * Live users/roles/departments + workforce summary + recruitment overview.
 */
import { KeyRound, Shield, Users } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { useAuthenticatedUser } from '@/features/auth/hooks/useAuthenticatedUser'
import { getUserDisplayName } from '@/features/auth/utils/authUser'
import { useOwnEmployeeProfile } from '@/features/employees/hooks/useOwnEmployeeProfile'
import { cn } from '@/lib/utils'
import { useGetDashboardSummaryQuery } from '@/features/dashboard/api/dashboardApi'
import { DASH_SHELL, WelcomeSection } from '@/features/dashboard/components/shared'
import { useShouldFetchDashboardSummary } from '@/features/dashboard/hooks/useShouldFetchDashboardSummary'
import { useGetEmployeesByDepartmentQuery } from '@/features/employees/api/employeeDashboardApi'
import { useListDepartmentsQuery } from '@/features/organization/api/departmentsApi'
import { useGetDashboardOverviewQuery } from '@/features/recruitment/api/analyticsApi'
import { Can } from '@/features/rbac/components/Can'
import { useListRolesQuery } from '@/features/roles/api/rolesApi'
import { useListUsersQuery } from '@/features/users/api/usersApi'
import { getApiErrorMessage } from '@/services/api/errors'

import { SuperAdminDashboardSections } from '../components/SuperAdminDashboardSections'
import { SuperAdminMobileDashboard } from '../components/SuperAdminMobileDashboard'

function useSuperAdminDashboardData() {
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

  const sectionProps = {
    statsLoading: users.isLoading || summary.isLoading,
    totalUsers: users.data?.pagination.total,
    activeUsersTotal: activeUsersQuery.data?.pagination.total,
    inactiveUsersTotal: inactiveUsersQuery.data?.pagination.total,
    totalEmployees: summary.data?.totalEmployees,
    totalDepartments: departments.data?.pagination.total,
    totalRoles: roles.data?.pagination?.total ?? roleItems.length,
    usersErrorHint: users.isError
      ? getApiErrorMessage(users.error, 'Users unavailable')
      : undefined,
    activeUsersErrorHint: activeUsersQuery.isError
      ? getApiErrorMessage(activeUsersQuery.error, 'Active count unavailable')
      : undefined,
    inactiveUsersErrorHint: inactiveUsersQuery.isError
      ? getApiErrorMessage(inactiveUsersQuery.error, 'Inactive count unavailable')
      : undefined,
    summaryErrorHint: summary.isError
      ? getApiErrorMessage(summary.error, 'Summary unavailable')
      : undefined,
    roleChart,
    rolesError: roles.isError,
    rolesErrorMessage: getApiErrorMessage(roles.error, 'API error'),
    deptChart,
    byDeptError: byDept.isError,
    byDeptErrorMessage: getApiErrorMessage(byDept.error, 'API error'),
    recruitmentError: recruitment.error,
    recruitmentData: recruitment.data,
  }

  return sectionProps
}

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

  const sectionProps = useSuperAdminDashboardData()

  return (
    <>
      <div className="lg:hidden">
        <SuperAdminMobileDashboard displayName={displayName} {...sectionProps} />
      </div>

      <div className={cn(DASH_SHELL, 'hidden lg:block')}>
        <WelcomeSection
          title={`Welcome Back, ${displayName}`}
          subtitle="Monitor your HRMS organization and system-wide activities."
          trailing={
            <>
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
            </>
          }
        />

        <SuperAdminDashboardSections {...sectionProps} />
      </div>
    </>
  )
}

export default SuperAdminDashboardPage
import {
  Building2,
  Briefcase,
  KeyRound,
  Shield,
  Users,
} from 'lucide-react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import {
  DashboardChartCard,
  DashboardEmptyState,
  DashboardStatCard,
  DashboardStatSkeletonGrid,
  OverviewMetricTile,
  QuickActionCard,
} from '@/features/dashboard/components/shared'
import type { RecruitmentDashboardOverview } from '@/features/recruitment/api/analyticsApi.types'
import { recruitmentDashboardMiniStats } from '@/features/recruitment/utils/recruitmentOverviewStatLinks'
import { getApiErrorMessage } from '@/services/api/errors'

import {
  SuperAdminDashboardDonutCharts,
  type SuperAdminDonutChartRow,
} from './SuperAdminDashboardDonutCharts'
import { SuperAdminDashboardMobileStats } from './SuperAdminDashboardMobileStats'

export type SuperAdminDashboardSectionsProps = {
  statsLayout?: 'desktop' | 'mobile'
  statsLoading: boolean
  totalUsers: number | undefined
  activeUsersTotal: number | undefined
  inactiveUsersTotal: number | undefined
  totalEmployees: number | string | undefined
  totalDepartments: number | string | undefined
  totalRoles: number | string | undefined
  usersErrorHint?: string
  activeUsersErrorHint?: string
  inactiveUsersErrorHint?: string
  summaryErrorHint?: string
  roleChart: SuperAdminDonutChartRow[]
  rolesError: boolean
  rolesErrorMessage: string
  deptChart: SuperAdminDonutChartRow[]
  byDeptError: boolean
  byDeptErrorMessage: string
  recruitmentError: unknown
  recruitmentData: RecruitmentDashboardOverview | undefined
  donutChartHeightClass?: string
}

export function SuperAdminDashboardSections({
  statsLoading,
  totalUsers,
  activeUsersTotal,
  inactiveUsersTotal,
  totalEmployees,
  totalDepartments,
  totalRoles,
  usersErrorHint,
  activeUsersErrorHint,
  inactiveUsersErrorHint,
  summaryErrorHint,
  roleChart,
  rolesError,
  rolesErrorMessage,
  deptChart,
  byDeptError,
  byDeptErrorMessage,
  recruitmentError,
  recruitmentData,
  donutChartHeightClass,
  statsLayout = 'desktop',
}: SuperAdminDashboardSectionsProps) {
  const recruitmentIsError = Boolean(recruitmentError)

  return (
  <>
    {statsLayout === 'mobile' ? (
      <SuperAdminDashboardMobileStats
        statsLoading={statsLoading}
        totalUsers={totalUsers}
        activeUsersTotal={activeUsersTotal}
        inactiveUsersTotal={inactiveUsersTotal}
        totalEmployees={totalEmployees}
        totalDepartments={totalDepartments}
        totalRoles={totalRoles}
      />
    ) : statsLoading ? (
      <DashboardStatSkeletonGrid count={6} />
    ) : (
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <DashboardStatCard
          label="Total Users"
          value={totalUsers ?? '—'}
          icon={Users}
          to="/superadmin/users"
          hint={usersErrorHint}
        />
        <DashboardStatCard
          label="Active Users"
          value={activeUsersTotal ?? '—'}
          icon={Users}
          to="/superadmin/users?active=true"
          hint={activeUsersErrorHint}
        />
        <DashboardStatCard
          label="Inactive Users"
          value={inactiveUsersTotal ?? '—'}
          icon={Users}
          to="/superadmin/users?active=false"
          hint={inactiveUsersErrorHint}
        />
        <DashboardStatCard
          label="Total Employees"
          value={totalEmployees ?? '—'}
          icon={Users}
          to="/superadmin/employees"
          hint={summaryErrorHint}
        />
        <DashboardStatCard
          label="Total Departments"
          value={totalDepartments ?? '—'}
          icon={Building2}
          to="/superadmin/departments"
        />
        <DashboardStatCard
          label="Total Roles"
          value={totalRoles ?? '—'}
          icon={Shield}
          to="/superadmin/roles"
        />
      </div>
    )}

    <SuperAdminDashboardDonutCharts
      roleChart={roleChart}
      rolesError={rolesError}
      rolesErrorMessage={rolesErrorMessage}
      deptChart={deptChart}
      byDeptError={byDeptError}
      byDeptErrorMessage={byDeptErrorMessage}
      chartHeightClass={donutChartHeightClass}
    />

    <DashboardChartCard
      title="Recruitment Overview"
      description="Hiring pipeline summary for the current month."
    >
      {recruitmentIsError ? (
        <DashboardEmptyState
          title="Recruitment overview unavailable"
          description={getApiErrorMessage(recruitmentError, 'API error')}
        />
      ) : !recruitmentData ? (
        <DashboardEmptyState
          title="No recruitment activity this month"
          description="Published jobs and applications will appear when the analytics API returns data."
        />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
          {recruitmentDashboardMiniStats('/superadmin', recruitmentData).map((item) => (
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
  </>
  )
}
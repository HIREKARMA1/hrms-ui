import { Building2, Shield, UserCheck, UserMinus, Users } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'

import {
  EMP_MOBILE_CARD,
  EMP_MOBILE_MUTED,
  EMP_MOBILE_SECTION_TITLE,
} from '@/features/employee/components/mobile/employeeMobileUi'
import { cn } from '@/lib/utils'
import { Skeleton } from '@/components/ui/skeleton'

type SuperAdminDashboardMobileStatsProps = {
  statsLoading: boolean
  totalUsers: number | undefined
  activeUsersTotal: number | undefined
  inactiveUsersTotal: number | undefined
  totalEmployees: number | string | undefined
  totalDepartments: number | string | undefined
  totalRoles: number | string | undefined
}

type StatDef = {
  label: string
  value: number | string | undefined
  to: string
  icon: LucideIcon
  tileClass: string
  iconClass: string
}

function formatStatValue(value: number | string | undefined, loading: boolean): string {
  if (loading) return '—'
  if (value === undefined || value === null) return '—'
  return String(value)
}

function MobileStatSkeletonGrid() {
  return (
    <div
      className="grid grid-cols-2 gap-3"
      aria-busy="true"
      aria-label="Loading dashboard statistics"
    >
      {Array.from({ length: 6 }).map((_, index) => (
        <div key={index} className={cn(EMP_MOBILE_CARD, 'flex items-center gap-2.5 p-3')}>
          <Skeleton className="h-10 w-10 shrink-0 rounded-[11px]" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-5 w-10" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function SuperAdminDashboardMobileStats({
  statsLoading,
  totalUsers,
  activeUsersTotal,
  inactiveUsersTotal,
  totalEmployees,
  totalDepartments,
  totalRoles,
}: SuperAdminDashboardMobileStatsProps) {
  const stats: StatDef[] = [
    {
      label: 'Total users',
      value: totalUsers,
      to: '/superadmin/users',
      icon: Users,
      tileClass: 'bg-[#CCFBF1]',
      iconClass: 'text-[#0F766E]',
    },
    {
      label: 'Active users',
      value: activeUsersTotal,
      to: '/superadmin/users?active=true',
      icon: UserCheck,
      tileClass: 'bg-[#E7F6EC]',
      iconClass: 'text-[#16A34A]',
    },
    {
      label: 'Inactive users',
      value: inactiveUsersTotal,
      to: '/superadmin/users?active=false',
      icon: UserMinus,
      tileClass: 'bg-[#FDEAEA]',
      iconClass: 'text-[#EF4444]',
    },
    {
      label: 'Total employees',
      value: totalEmployees,
      to: '/superadmin/employees',
      icon: Users,
      tileClass: 'bg-[#E6EFFE]',
      iconClass: 'text-[#3B82F6]',
    },
    {
      label: 'Departments',
      value: totalDepartments,
      to: '/superadmin/departments',
      icon: Building2,
      tileClass: 'bg-[#FEF3DC]',
      iconClass: 'text-[#B45309]',
    },
    {
      label: 'Roles',
      value: totalRoles,
      to: '/superadmin/roles',
      icon: Shield,
      tileClass: 'bg-[#F3E8FF]',
      iconClass: 'text-[#7C3AED]',
    },
  ]

  return (
    <section className="space-y-2.5">
      <div>
        <h2 className={EMP_MOBILE_SECTION_TITLE}>Organization at a glance</h2>
        <p className={cn(EMP_MOBILE_MUTED, 'mt-1')}>Users, employees, and structure.</p>
      </div>
      {statsLoading ? (
        <MobileStatSkeletonGrid />
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {stats.map((stat) => {
            const Icon = stat.icon
            return (
              <Link
                key={stat.to}
                to={stat.to}
                className={cn(
                  EMP_MOBILE_CARD,
                  'flex items-center gap-2.5 p-3 no-underline shadow-[0_2px_8px_rgba(23,33,58,0.04)]',
                )}
              >
                <div
                  className={cn(
                    'flex h-10 w-10 shrink-0 items-center justify-center rounded-[11px]',
                    stat.tileClass,
                  )}
                >
                  <Icon className={cn('h-5 w-5', stat.iconClass)} aria-hidden />
                </div>
                <div className="min-w-0">
                  <p className="text-[12px] font-medium text-[#667085]">{stat.label}</p>
                  <p className="truncate text-lg font-bold leading-tight text-[#17213A]">
                    {formatStatValue(stat.value, statsLoading)}
                  </p>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </section>
  )
}
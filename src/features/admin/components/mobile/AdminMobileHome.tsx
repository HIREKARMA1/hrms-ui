import type { ReactNode } from 'react'
import {
  Briefcase,
  Building2,
  CalendarDays,
  ClipboardList,
  UserPlus,
  Users,
} from 'lucide-react'
import { Link } from 'react-router-dom'

import { EmployeeMobileHeader } from '@/features/employee/components/mobile/EmployeeMobileHeader'
import {
  EMP_MOBILE_CARD,
  EMP_MOBILE_CARD_FLAT,
  EMP_MOBILE_LINK,
  EMP_MOBILE_MUTED,
  EMP_MOBILE_SECTION_TITLE,
} from '@/features/employee/components/mobile/employeeMobileUi'
import { useGetDashboardSummaryQuery } from '@/features/dashboard/api/dashboardApi'
import { useShouldFetchDashboardSummary } from '@/features/dashboard/hooks/useShouldFetchDashboardSummary'
import {
  useGetAbsentTodayQuery,
  useGetLateArrivalsTodayQuery,
  useGetNewJoinersQuery,
  useGetOnLeaveTodayQuery,
  useGetPresentTodayQuery,
} from '@/features/employees/api/employeeDashboardApi'
import {
  attendanceOverviewStatPath,
  employeeOverviewStatPath,
  workforceExtendedStatPath,
} from '@/features/employees/utils/employeeOverviewStatLinks'
import { useGetDashboardOverviewQuery } from '@/features/recruitment/api/analyticsApi'
import { useListUsersQuery } from '@/features/users/api/usersApi'
import { cn } from '@/lib/utils'

type AdminMobileHomeProps = {
  prefix: '/hradmin' | '/superadmin'
  variant?: 'hr' | 'superadmin'
}

export function AdminMobileHome({
  prefix,
  variant = 'hr',
}: AdminMobileHomeProps) {
  const shouldFetchSummary = useShouldFetchDashboardSummary()
  const summary = useGetDashboardSummaryQuery(undefined, { skip: !shouldFetchSummary })
  const present = useGetPresentTodayQuery({ page: 1, limit: 1 })
  const absent = useGetAbsentTodayQuery({ page: 1, limit: 1 })
  const onLeave = useGetOnLeaveTodayQuery({ page: 1, limit: 1 })
  const late = useGetLateArrivalsTodayQuery({ page: 1, limit: 1 })
  const joiners = useGetNewJoinersQuery({ page: 1, limit: 5 })
  const recruitment = useGetDashboardOverviewQuery()
  const users = useListUsersQuery(
    { page: 1, limit: 1 },
    { skip: variant !== 'superadmin' },
  )

  const s = summary.data
  const openJobs = recruitment.data?.openJobs ?? null
  const applications = recruitment.data?.totalApplications ?? null

  return (
    <div className="pb-2">
      <EmployeeMobileHeader overlap />

      <div className="relative z-10 -mt-10 space-y-3.5 px-4">
        {/* Today snapshot hero */}
        <section className={cn(EMP_MOBILE_CARD, 'px-4 py-4')}>
          <p className={EMP_MOBILE_MUTED}>Workforce today</p>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <HeroMetric
              label="Present"
              value={present.data?.pagination.total ?? '—'}
              to={attendanceOverviewStatPath(prefix, 'present')}
            />
            <HeroMetric
              label="Absent"
              value={absent.data?.pagination.total ?? '—'}
              to={attendanceOverviewStatPath(prefix, 'absent')}
            />
            <HeroMetric
              label="On leave"
              value={onLeave.data?.pagination.total ?? s?.onLeaveEmployees ?? '—'}
              to={employeeOverviewStatPath(prefix, 'onLeave')}
            />
          </div>
        </section>

        {/* 2×2 stats */}
        <section className="grid grid-cols-2 gap-3">
          {variant === 'superadmin' ? (
            <StatCard
              label="Total users"
              value={users.data?.pagination.total ?? '—'}
              hint="system accounts"
              to={`${prefix}/users`}
            />
          ) : (
            <StatCard
              label="Total employees"
              value={s?.totalEmployees ?? '—'}
              hint="all records"
              to={employeeOverviewStatPath(prefix, 'total')}
            />
          )}
          <StatCard
            label="Active employees"
            value={s?.activeEmployees ?? '—'}
            hint="currently active"
            to={employeeOverviewStatPath(prefix, 'activeInactive')}
          />
          <StatCard
            label="Late arrivals"
            value={late.data?.pagination.total ?? '—'}
            hint="today"
            to={attendanceOverviewStatPath(prefix, 'late')}
          />
          <StatCard
            label="New joiners"
            value={joiners.data?.pagination.total ?? '—'}
            hint="recent hires"
            to={workforceExtendedStatPath(prefix, 'newJoiners')}
          />
        </section>

        {/* Quick actions */}
        <section className="space-y-2.5 pt-0.5">
          <h2 className={EMP_MOBILE_SECTION_TITLE}>Quick actions</h2>
          <div className="grid grid-cols-4 gap-2.5">
            <QuickAction to={`${prefix}/employees`} icon={Users} label="Employees" />
            <QuickAction
              to={`${prefix}/attendance`}
              icon={ClipboardList}
              label="Attendance"
            />
            <QuickAction to={`${prefix}/leave`} icon={CalendarDays} label="Leave" />
            <QuickAction
              to={`${prefix}/recruitment`}
              icon={Briefcase}
              label="Recruit"
            />
          </div>
        </section>

        {/* Recruitment snapshot */}
        <ListSection
          title="Recruitment"
          actionLabel="Open"
          actionTo={`${prefix}/recruitment`}
        >
          <div className="grid grid-cols-2 gap-3 px-4 py-4">
            <MiniStat label="Open jobs" value={openJobs == null ? '—' : String(openJobs)} />
            <MiniStat
              label="Applications"
              value={applications == null ? '—' : String(applications)}
            />
          </div>
        </ListSection>

        {/* Shortcuts */}
        <section className="space-y-2.5">
          <h2 className={EMP_MOBILE_SECTION_TITLE}>Shortcuts</h2>
          <div className={cn(EMP_MOBILE_CARD_FLAT, 'divide-y divide-[#EEF0F6]')}>
            <ShortcutRow
              to={`${prefix}/employees`}
              icon={UserPlus}
              title="Employee directory"
              subtitle="Browse and manage people"
            />
            <ShortcutRow
              to={`${prefix}/departments`}
              icon={Building2}
              title="Departments"
              subtitle="Organisation structure"
            />
            <ShortcutRow
              to={`${prefix}/leads`}
              icon={Briefcase}
              title="Leads"
              subtitle="Pipeline and follow-ups"
            />
          </div>
        </section>
      </div>
    </div>
  )
}

function HeroMetric({
  label,
  value,
  to,
}: {
  label: string
  value: string | number
  to: string
}) {
  return (
    <Link to={to} className="rounded-xl bg-[#F7F8FC] px-2.5 py-2.5 no-underline">
      <p className="text-[11px] font-medium text-[#667085]">{label}</p>
      <p className="mt-1 text-[20px] font-bold tabular-nums text-[#17213A]">{value}</p>
    </Link>
  )
}

function StatCard({
  label,
  value,
  hint,
  to,
}: {
  label: string
  value: string | number
  hint: string
  to: string
}) {
  return (
    <Link
      to={to}
      className={cn(
        EMP_MOBILE_CARD_FLAT,
        'flex min-h-[104px] flex-col justify-center px-3.5 py-3.5 no-underline',
      )}
    >
      <p className={EMP_MOBILE_MUTED}>{label}</p>
      <p className="mt-1.5 truncate text-[22px] font-bold leading-none tracking-tight text-[#17213A]">
        {value}
      </p>
      <p className={cn(EMP_MOBILE_MUTED, 'mt-1.5')}>{hint}</p>
    </Link>
  )
}

function QuickAction({
  to,
  icon: Icon,
  label,
}: {
  to: string
  icon: typeof Users
  label: string
}) {
  return (
    <Link
      to={to}
      className={cn(
        EMP_MOBILE_CARD_FLAT,
        'flex flex-col items-center gap-2 px-1.5 py-3 no-underline',
      )}
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-[0.85rem] bg-[#F0FDFA] text-[#0F766E]">
        <Icon className="h-5 w-5" strokeWidth={1.9} />
      </span>
      <span className="text-center text-[11px] font-semibold leading-tight text-[#17213A]">
        {label}
      </span>
    </Link>
  )
}

function ListSection({
  title,
  actionLabel,
  actionTo,
  children,
}: {
  title: string
  actionLabel: string
  actionTo: string
  children: ReactNode
}) {
  return (
    <section className="space-y-2.5">
      <div className="flex items-center justify-between gap-2 px-0.5">
        <h2 className={EMP_MOBILE_SECTION_TITLE}>{title}</h2>
        <Link to={actionTo} className={cn(EMP_MOBILE_LINK, 'no-underline')}>
          {actionLabel}
        </Link>
      </div>
      <div className={EMP_MOBILE_CARD_FLAT}>{children}</div>
    </section>
  )
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className={EMP_MOBILE_MUTED}>{label}</p>
      <p className="mt-1 text-[20px] font-bold text-[#17213A]">{value}</p>
    </div>
  )
}

function ShortcutRow({
  to,
  icon: Icon,
  title,
  subtitle,
}: {
  to: string
  icon: typeof Users
  title: string
  subtitle: string
}) {
  return (
    <Link to={to} className="flex items-center gap-3 px-4 py-3.5 no-underline">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F0FDFA] text-[#0F766E]">
        <Icon className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[14px] font-semibold text-[#17213A]">{title}</span>
        <span className={cn(EMP_MOBILE_MUTED, 'block')}>{subtitle}</span>
      </span>
    </Link>
  )
}

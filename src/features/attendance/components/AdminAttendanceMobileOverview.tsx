import {
  CalendarDays,
  Clock,
  Clock3,
  ClipboardList,
  FileText,
  Sunset,
  UserCheck,
  Users,
  UserX,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'

import { useAuthenticatedUser } from '@/features/auth/hooks/useAuthenticatedUser'
import { getUserDisplayName } from '@/features/auth/utils/authUser'
import {
  attendanceOverviewStatPath,
  type AttendanceOverviewStatId,
} from '@/features/employees/utils/employeeOverviewStatLinks'
import { cn } from '@/lib/utils'

import { useAttendanceOverviewTodayMetrics } from '../hooks/useAttendanceOverviewTodayMetrics'
import { employeeAttendanceGreeting } from '../utils/employeeAttendanceGreeting'
import { AttendanceOverviewRegularizations } from './AttendanceOverviewRegularizations'
import { AttendanceOverviewTodaySummary } from './AttendanceOverviewTodaySummary'

type AdminAttendanceMobileOverviewProps = {
  prefix: '/hradmin' | '/superadmin'
}

type StatDef = {
  id: AttendanceOverviewStatId
  label: string
  icon: LucideIcon
  tileClass: string
  iconClass: string
  value: number
}

export function AdminAttendanceMobileOverview({
  prefix,
}: AdminAttendanceMobileOverviewProps) {
  const { user } = useAuthenticatedUser()
  const displayName = user ? getUserDisplayName(user) : 'Admin'
  const firstName = displayName.split(/\s+/)[0] ?? displayName
  const greeting = employeeAttendanceGreeting(firstName)
  const metrics = useAttendanceOverviewTodayMetrics()

  const stats: StatDef[] = [
    {
      id: 'present',
      label: 'Present today',
      icon: UserCheck,
      tileClass: 'bg-[#E7F6EC]',
      iconClass: 'text-[#16A34A]',
      value: metrics.presentToday,
    },
    {
      id: 'absent',
      label: 'Absent today',
      icon: UserX,
      tileClass: 'bg-[#FDEAEA]',
      iconClass: 'text-[#EF4444]',
      value: metrics.absentToday,
    },
    {
      id: 'leave',
      label: 'On leave',
      icon: CalendarDays,
      tileClass: 'bg-[#E6EFFE]',
      iconClass: 'text-[#3B82F6]',
      value: metrics.onLeaveToday,
    },
    {
      id: 'late',
      label: 'Late arrivals',
      icon: Clock,
      tileClass: 'bg-[#FEF3DC]',
      iconClass: 'text-[#B45309]',
      value: metrics.lateToday,
    },
    {
      id: 'total',
      label: 'Total employees',
      icon: Users,
      tileClass: 'bg-[#CCFBF1]',
      iconClass: 'text-[#0F766E]',
      value: metrics.totalEmployees,
    },
    {
      id: 'half',
      label: 'Half-day',
      icon: Sunset,
      tileClass: 'bg-[#F3E8FF]',
      iconClass: 'text-[#7C3AED]',
      value: metrics.halfDayToday,
    },
  ]

  const shortcuts = [
    {
      to: `${prefix}/attendance/daily`,
      title: 'Daily attendance',
      subtitle: 'Live day report',
      icon: ClipboardList,
    },
    {
      to: `${prefix}/attendance/regularization`,
      title: 'Regularization',
      subtitle: 'Review requests',
      icon: FileText,
    },
    {
      to: `${prefix}/attendance/reports`,
      title: 'Reports',
      subtitle: 'Policy reports',
      icon: FileText,
    },
  ]

  return (
    <div className="space-y-4 px-4 pb-2">
      <section className="relative overflow-hidden rounded-[1.25rem] border border-[#D8F3EE] bg-gradient-to-br from-[#E6F7F5] via-[#F0FDFA] to-[#F7F8FC] px-4 py-5">
        <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-[#0F766E]/10 blur-2xl" />
        <div className="relative flex items-start gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-[#0F766E] shadow-[0_2px_8px_rgba(15,118,110,0.12)]">
            <Clock3 className="h-5 w-5" aria-hidden />
          </div>
          <div className="min-w-0">
            <h1 className="text-[20px] font-bold tracking-tight text-[#17213A]">
              {greeting}
            </h1>
            <p className="mt-1 text-[13px] text-[#667085]">
              Organisation attendance overview for today.
            </p>
          </div>
        </div>
      </section>

      <section className="space-y-2.5">
        <h2 className="px-0.5 text-[16px] font-bold text-[#17213A]">Today at a glance</h2>
        <div className="grid grid-cols-2 gap-3">
          {stats.map((stat) => {
            const Icon = stat.icon
            const to = attendanceOverviewStatPath(prefix, stat.id)
            return (
              <Link
                key={stat.id}
                to={to}
                className="flex items-center gap-3 rounded-[1.25rem] border border-[#E8EBF2] bg-white p-3 no-underline shadow-[0_2px_8px_rgba(23,33,58,0.04)]"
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
                    {metrics.statsLoading ? '—' : stat.value}
                  </p>
                </div>
              </Link>
            )
          })}
        </div>
      </section>

      <section className="space-y-2.5">
        <h2 className="px-0.5 text-[16px] font-bold text-[#17213A]">Shortcuts</h2>
        <div className="divide-y divide-[#EEF0F6] rounded-[1.25rem] border border-[#E8EBF2] bg-white shadow-[0_2px_8px_rgba(23,33,58,0.04)]">
          {shortcuts.map((item) => {
            const Icon = item.icon
            return (
              <Link
                key={item.to}
                to={item.to}
                className="flex items-center gap-3 px-4 py-3.5 no-underline"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F0FDFA] text-[#0F766E]">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] font-semibold text-[#17213A]">
                    {item.title}
                  </span>
                  <span className="block text-[12px] text-[#667085]">{item.subtitle}</span>
                </span>
              </Link>
            )
          })}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="px-0.5 text-[16px] font-bold text-[#17213A]">Live summary</h2>
        <div className="overflow-hidden rounded-[1.25rem] border border-[#E8EBF2] bg-white p-3 shadow-[0_2px_8px_rgba(23,33,58,0.04)]">
          <AttendanceOverviewTodaySummary />
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="px-0.5 text-[16px] font-bold text-[#17213A]">Regularizations</h2>
        <div className="overflow-hidden rounded-[1.25rem] border border-[#E8EBF2] bg-white p-3 shadow-[0_2px_8px_rgba(23,33,58,0.04)]">
          <AttendanceOverviewRegularizations />
        </div>
      </section>
    </div>
  )
}

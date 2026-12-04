import {
  CalendarDays,
  Clock,
  ClipboardList,
  FileText,
  Sunset,
  UserCheck,
  Users,
  UserX,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'

import {
  EMP_MOBILE_CARD,
  EMP_MOBILE_MUTED,
  EMP_MOBILE_SECTION_TITLE,
} from '@/features/employee/components/mobile/employeeMobileUi'
import {
  attendanceOverviewStatPath,
  type AttendanceOverviewStatId,
} from '@/features/employees/utils/employeeOverviewStatLinks'
import { cn } from '@/lib/utils'

import { useAttendanceOverviewTodayMetrics } from '../hooks/useAttendanceOverviewTodayMetrics'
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
    <div className="space-y-3.5 pb-2">
      <section className="space-y-2.5">
        <div>
          <h2 className={EMP_MOBILE_SECTION_TITLE}>Today at a glance</h2>
          <p className={cn(EMP_MOBILE_MUTED, 'mt-1')}>
            Organisation attendance overview for today.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {stats.map((stat) => {
            const Icon = stat.icon
            const to = attendanceOverviewStatPath(prefix, stat.id)
            return (
              <Link
                key={stat.id}
                to={to}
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
                    {metrics.statsLoading ? '—' : stat.value}
                  </p>
                </div>
              </Link>
            )
          })}
        </div>
      </section>

      <section className="space-y-2.5">
        <h2 className={EMP_MOBILE_SECTION_TITLE}>Shortcuts</h2>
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

      <section className="space-y-2.5">
        <h2 className={EMP_MOBILE_SECTION_TITLE}>Live summary</h2>
        <div className="overflow-hidden rounded-[1.25rem] border border-[#E8EBF2] bg-white p-3 shadow-[0_2px_8px_rgba(23,33,58,0.04)]">
          <AttendanceOverviewTodaySummary />
        </div>
      </section>

      <section className="space-y-2.5">
        <h2 className={EMP_MOBILE_SECTION_TITLE}>Regularizations</h2>
        <div className="overflow-hidden rounded-[1.25rem] border border-[#E8EBF2] bg-white p-3 shadow-[0_2px_8px_rgba(23,33,58,0.04)]">
          <AttendanceOverviewRegularizations />
        </div>
      </section>
    </div>
  )
}

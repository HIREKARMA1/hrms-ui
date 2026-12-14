import {
  CalendarDays,
  Clock,
  UserCheck,
  Users,
  UserX,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { OverviewStatLink } from '@/components/navigation/OverviewStatLink'

import { Card, CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import {
  EMP_MOBILE_CARD_FLAT,
  EMP_MOBILE_MUTED,
} from '@/features/employee/components/mobile/employeeMobileUi'
import { useOptionalFeatureAccess } from '@/features/rbac/hooks/useFeatureAccess'
import { useOptionalRbacSession } from '@/features/rbac/hooks/useRbacSession'
import { cn } from '@/lib/utils'
import { getApiErrorMessage } from '@/services/api/errors'

import {
  useGetAbsentTodayQuery,
  useGetLateArrivalsTodayQuery,
  useGetOnLeaveTodayQuery,
  useGetPresentTodayQuery,
} from '../api/employeeDashboardApi'
import { useEmployeeSummary } from '../hooks/useEmployeeSummary'
import {
  attendanceOverviewStatPath,
  employeeOverviewStatPath,
} from '../utils/employeeOverviewStatLinks'

const STAT_LINK_CLASS =
  'block cursor-pointer rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] focus-visible:ring-offset-2'
const STAT_CARD_INTERACTIVE =
  'border-[#E2E6EF] shadow-sm transition-[box-shadow,border-color,background-color] duration-200 hover:border-[#14B8A6]/55 hover:bg-[#CCFBF1]/30 hover:shadow-md'
const SPLIT_LINK_CLASS =
  'rounded-lg px-1.5 py-0.5 transition-colors duration-200 hover:bg-[#CCFBF1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]'

function percentOf(value: number, total: number) {
  return total > 0 ? Math.round((value / total) * 100) : 0
}

/**
 * Headcount from GET /dashboard/summary.
 * Present / absent / late / on-leave today from dedicated dashboard attendance & leave APIs.
 * Mobile cards match the dashboard stacked StatCard layout (label / value / hint).
 */
export function EmployeeStatsCards() {
  const { canAccess } = useOptionalFeatureAccess()
  const prefix = useOptionalRbacSession()?.routePrefix
  const linkBase =
    prefix === '/hradmin' || prefix === '/superadmin' ? prefix : undefined
  const canReadLeaves = canAccess('employee.leaveAnalytics')
  const { summary, isLoading, isError, error } = useEmployeeSummary()

  const presentQuery = useGetPresentTodayQuery({ page: 1, limit: 1 })
  const absentQuery = useGetAbsentTodayQuery({ page: 1, limit: 1 })
  const lateQuery = useGetLateArrivalsTodayQuery({ page: 1, limit: 1 })
  const onLeaveQuery = useGetOnLeaveTodayQuery(
    { page: 1, limit: 1 },
    { skip: !canReadLeaves },
  )

  const totalEmployees = summary?.totalEmployees ?? 0
  const activeEmployees = summary?.activeEmployees ?? 0
  const inactiveEmployees = summary?.inactiveEmployees ?? 0
  const presentToday = presentQuery.data?.pagination.total ?? 0
  const absentToday = absentQuery.data?.pagination.total ?? 0
  const lateArrivals = lateQuery.data?.pagination.total ?? 0
  const onLeave =
    canReadLeaves && onLeaveQuery.data
      ? onLeaveQuery.data.pagination.total
      : (summary?.onLeaveEmployees ?? 0)

  const activePercent = percentOf(activeEmployees, totalEmployees)
  const presentPercent = percentOf(presentToday, totalEmployees)
  const absentPercent = percentOf(absentToday, totalEmployees)
  const onLeavePercent = percentOf(onLeave, totalEmployees)

  const value = (loading: boolean, content: ReactNode) =>
    loading ? <Skeleton className="mt-2 h-9 w-16" /> : content

  const attendanceError =
    presentQuery.isError || absentQuery.isError || lateQuery.isError || onLeaveQuery.isError
      ? getApiErrorMessage(
          presentQuery.error ?? absentQuery.error ?? lateQuery.error ?? onLeaveQuery.error,
          'Could not load today’s attendance metrics.',
        )
      : null

  const paths = linkBase
    ? {
        total: employeeOverviewStatPath(linkBase, 'total'),
        active: employeeOverviewStatPath(linkBase, 'active'),
        inactive: employeeOverviewStatPath(linkBase, 'inactive'),
        present: attendanceOverviewStatPath(linkBase, 'present'),
        absent: attendanceOverviewStatPath(linkBase, 'absent'),
        onLeave: employeeOverviewStatPath(linkBase, 'onLeave'),
        late: attendanceOverviewStatPath(linkBase, 'late'),
      }
    : null

  const mobileCards = [
    {
      label: 'Total employees',
      value: isLoading ? null : totalEmployees,
      hint: 'all records',
      to: paths?.total,
    },
    {
      label: 'Active employees',
      value: isLoading ? null : activeEmployees,
      hint: 'currently active',
      to: paths?.active,
    },
    {
      label: 'Present today',
      value: presentQuery.isLoading ? null : presentToday,
      hint: `${presentPercent}% of workforce`,
      to: paths?.present,
    },
    {
      label: 'Absent today',
      value: absentQuery.isLoading ? null : absentToday,
      hint: `${absentPercent}% of workforce`,
      to: paths?.absent,
    },
    {
      label: 'On leave',
      value: (canReadLeaves ? onLeaveQuery.isLoading : isLoading) ? null : onLeave,
      hint: canReadLeaves
        ? `${onLeavePercent}% on approved leave`
        : `${onLeavePercent}% with On Leave status`,
      to: paths?.onLeave,
    },
    {
      label: 'Late arrivals',
      value: lateQuery.isLoading ? null : lateArrivals,
      hint: 'today',
      to: paths?.late,
    },
  ] as const

  const desktopCards = [
    {
      key: 'total',
      to: paths?.total,
      ariaLabel: `Total Employees: ${totalEmployees}. Open employee directory`,
      card: (
        <Card className={cn(STAT_CARD_INTERACTIVE, !paths && 'border-border-soft shadow-sm')}>
          <CardContent className="flex items-start justify-between gap-3 p-5">
            <div>
              <p className="text-sm font-medium text-text-secondary">Total Employees</p>
              {value(isLoading, <p className="mt-2 text-3xl font-bold text-navy">{totalEmployees}</p>)}
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-lavender text-brand-500" aria-hidden="true">
              <Users className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      ),
    },
    {
      key: 'present',
      to: paths?.present,
      ariaLabel: `Present Today: ${presentToday}. Open present employees`,
      card: (
        <Card className={cn(STAT_CARD_INTERACTIVE, !paths && 'border-border-soft shadow-sm')}>
          <CardContent className="flex items-start justify-between gap-3 p-5">
            <div>
              <p className="text-sm font-medium text-text-secondary">Present Today</p>
              {value(
                presentQuery.isLoading,
                <p className="mt-2 text-3xl font-bold text-navy">{presentToday}</p>,
              )}
              <p className="mt-3 inline-flex items-center gap-2 text-xs font-medium text-[#16A34A]">
                <span className="h-2 w-2 rounded-full bg-[#16A34A]" />
                {presentPercent}% of workforce
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-[#16A34A]" aria-hidden="true">
              <UserCheck className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      ),
    },
    {
      key: 'absent',
      to: paths?.absent,
      ariaLabel: `Absent Today: ${absentToday}. Open absent employees`,
      card: (
        <Card className={cn(STAT_CARD_INTERACTIVE, !paths && 'border-border-soft shadow-sm')}>
          <CardContent className="flex items-start justify-between gap-3 p-5">
            <div>
              <p className="text-sm font-medium text-text-secondary">Absent Today</p>
              {value(
                absentQuery.isLoading,
                <p className="mt-2 text-3xl font-bold text-navy">{absentToday}</p>,
              )}
              <p className="mt-3 inline-flex items-center gap-2 text-xs font-medium text-[#EF4444]">
                <span className="h-2 w-2 rounded-full bg-[#EF4444]" />
                {absentPercent}% of workforce
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50 text-[#EF4444]" aria-hidden="true">
              <UserX className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      ),
    },
    {
      key: 'onLeave',
      to: paths?.onLeave,
      ariaLabel: `On Leave: ${onLeave}. Open leave calendar`,
      card: (
        <Card className={cn(STAT_CARD_INTERACTIVE, !paths && 'border-border-soft shadow-sm')}>
          <CardContent className="flex items-start justify-between gap-3 p-5">
            <div>
              <p className="text-sm font-medium text-text-secondary">On Leave</p>
              {value(
                canReadLeaves ? onLeaveQuery.isLoading : isLoading,
                <p className="mt-2 text-3xl font-bold text-navy">{onLeave}</p>,
              )}
              <p className="mt-3 inline-flex items-center gap-2 text-xs font-medium text-[#3B82F6]">
                <span className="h-2 w-2 rounded-full bg-[#3B82F6]" />
                {canReadLeaves
                  ? `${onLeavePercent}% on approved leave today`
                  : `${onLeavePercent}% with On Leave status`}
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-[#3B82F6]" aria-hidden="true">
              <CalendarDays className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      ),
    },
    {
      key: 'late',
      to: paths?.late,
      ariaLabel: `Late Arrivals: ${lateArrivals}. Open late arrivals`,
      card: (
        <Card className={cn(STAT_CARD_INTERACTIVE, !paths && 'border-border-soft shadow-sm')}>
          <CardContent className="flex items-start justify-between gap-3 p-5">
            <div>
              <p className="text-sm font-medium text-text-secondary">Late Arrivals</p>
              {value(
                lateQuery.isLoading,
                <p className="mt-2 text-3xl font-bold text-navy">{lateArrivals}</p>,
              )}
              <p className="mt-3 text-xs font-medium text-text-secondary">Today</p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-[#F59E0B]" aria-hidden="true">
              <Clock className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      ),
    },
  ] as const

  return (
    <div className="space-y-2">
      {isError ? (
        <p className="text-xs text-rose-700">
          {getApiErrorMessage(error, 'Could not load headcount.')}
        </p>
      ) : null}
      {attendanceError ? <p className="text-xs text-rose-700">{attendanceError}</p> : null}

      {/* Mobile — same stacked cards as dashboard (label / value / hint). */}
      <div className="grid grid-cols-2 gap-3 lg:hidden">
        {mobileCards.map((card) => (
          <MobileStatCard
            key={card.label}
            label={card.label}
            value={card.value}
            hint={card.hint}
            to={card.to}
          />
        ))}
      </div>

      {/* Desktop — detailed cards with navigation. */}
      <div className="hidden gap-4 sm:grid-cols-2 xl:grid-cols-3 lg:grid">
        {paths ? (
          <OverviewStatLink
            to={paths.total}
            className={STAT_LINK_CLASS}
            aria-label={`Total Employees: ${totalEmployees}. Open employee directory`}
          >
            {desktopCards[0].card}
          </OverviewStatLink>
        ) : (
          desktopCards[0].card
        )}

        <Card className={cn('border-[#E2E6EF] shadow-sm', paths && 'hover:border-[#14B8A6]/40')}>
          <CardContent className="space-y-4 p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-text-secondary">Active / Inactive</p>
                {value(
                  isLoading,
                  <p className="mt-2 flex flex-wrap items-baseline gap-1 text-3xl font-bold text-navy">
                    {paths ? (
                      <OverviewStatLink
                        to={paths.active}
                        className={cn(SPLIT_LINK_CLASS, 'cursor-pointer text-[#0F766E]')}
                        aria-label={`Active employees: ${activeEmployees}. Open active employees in directory`}
                      >
                        {activeEmployees}
                      </OverviewStatLink>
                    ) : (
                      <span>{activeEmployees}</span>
                    )}
                    <span className="text-lg font-semibold text-text-secondary">/</span>
                    {paths ? (
                      <OverviewStatLink
                        to={paths.inactive}
                        className={cn(SPLIT_LINK_CLASS, 'cursor-pointer text-text-secondary hover:text-[#0F766E]')}
                        aria-label={`Inactive employees: ${inactiveEmployees}. Open inactive employees in directory`}
                      >
                        {inactiveEmployees}
                      </OverviewStatLink>
                    ) : (
                      <span className="text-lg font-semibold text-text-secondary">{inactiveEmployees}</span>
                    )}
                  </p>,
                )}
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-[#16A34A]" aria-hidden="true">
                <UserCheck className="h-5 w-5" />
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs text-text-secondary">
                {paths ? (
                  <>
                    <OverviewStatLink
                      to={paths.active}
                      className={cn(SPLIT_LINK_CLASS, 'cursor-pointer')}
                      aria-label={`Active ${activePercent} percent. Open active employees`}
                    >
                      Active {activePercent}%
                    </OverviewStatLink>
                    <OverviewStatLink
                      to={paths.inactive}
                      className={cn(SPLIT_LINK_CLASS, 'cursor-pointer')}
                      aria-label={`Inactive ${percentOf(inactiveEmployees, totalEmployees)} percent. Open inactive employees`}
                    >
                      Inactive {percentOf(inactiveEmployees, totalEmployees)}%
                    </OverviewStatLink>
                  </>
                ) : (
                  <>
                    <span>Active {activePercent}%</span>
                    <span>Terminated {percentOf(inactiveEmployees, totalEmployees)}%</span>
                  </>
                )}
              </div>
              <Progress value={activePercent} />
            </div>
          </CardContent>
        </Card>

        {desktopCards.slice(1).map((item) =>
          item.to ? (
            <OverviewStatLink
              key={item.key}
              to={item.to}
              className={STAT_LINK_CLASS}
              aria-label={item.ariaLabel}
            >
              {item.card}
            </OverviewStatLink>
          ) : (
            <div key={item.key}>{item.card}</div>
          ),
        )}
      </div>
    </div>
  )
}

function MobileStatCard({
  label,
  value,
  hint,
  to,
}: {
  label: string
  value: number | null
  hint: string
  to?: string
}) {
  const body = (
    <>
      <p className={EMP_MOBILE_MUTED}>{label}</p>
      {value == null ? (
        <Skeleton className="mt-1.5 h-7 w-14" />
      ) : (
        <p className="mt-1.5 truncate text-[22px] font-bold leading-none tracking-tight text-[#17213A]">
          {value}
        </p>
      )}
      <p className={cn(EMP_MOBILE_MUTED, 'mt-1.5')}>{hint}</p>
    </>
  )

  if (to) {
    return (
      <OverviewStatLink
        to={to}
        aria-label={`${label}: ${value ?? '—'}. Open related view`}
        className={cn(
          EMP_MOBILE_CARD_FLAT,
          'flex min-h-[104px] cursor-pointer flex-col justify-center px-3.5 py-3.5 no-underline transition-shadow duration-200 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] focus-visible:ring-offset-2',
        )}
      >
        {body}
      </OverviewStatLink>
    )
  }

  return (
    <div
      className={cn(
        EMP_MOBILE_CARD_FLAT,
        'flex min-h-[104px] flex-col justify-center px-3.5 py-3.5',
      )}
    >
      {body}
    </div>
  )
}

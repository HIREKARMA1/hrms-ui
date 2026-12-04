import type { ReactNode } from 'react'
import {
  Briefcase,
  Clock3,
  Plus,
  UserRound,
} from 'lucide-react'
import { Link } from 'react-router-dom'

import { useAuthenticatedUser } from '@/features/auth/hooks/useAuthenticatedUser'
import { leaveTodayIso } from '@/features/leave/utils/leaveToday'
import { useGetLeaveBalanceQuery, useGetLeaveHistoryQuery } from '@/features/leave/api/leaveApi'
import { useGetHolidaysQuery } from '@/features/leave/api/holidaysApi'
import { useListMyPayslipsQuery } from '@/features/payroll/api/payrollApi'
import { JOBS_PAGE_SIZE, useListJobsQuery } from '@/features/recruitment/api/jobsApi'
import { cn } from '@/lib/utils'

import { useEmployeeDashboardData } from '../../hooks/useEmployeeDashboardData'
import { EmployeeMobileHeader } from './EmployeeMobileHeader'
import {
  EMP_MOBILE_CARD,
  EMP_MOBILE_CARD_FLAT,
  EMP_MOBILE_LINK,
  EMP_MOBILE_MUTED,
  EMP_MOBILE_SECTION_TITLE,
} from './employeeMobileUi'

function formatBalanceTotal(items: Array<{ availableLeaves?: number | null }> | undefined) {
  if (!items?.length) return null
  return items.reduce((sum, row) => sum + (row.availableLeaves ?? 0), 0)
}

function statusPillClass(status: string) {
  const s = status.toLowerCase()
  if (s.includes('present') || s.includes('approved') || s.includes('working')) {
    return 'bg-[#DCFCE7] text-[#166534]'
  }
  if (s.includes('pending') || s.includes('progress') || s.includes('late')) {
    return 'bg-[#FFEDD5] text-[#C2410C]'
  }
  if (s.includes('cancel') || s.includes('reject') || s.includes('absent')) {
    return 'bg-[#F2F4F7] text-[#667085]'
  }
  return 'bg-[#EEF2FF] text-[#4338CA]'
}

function formatShortDay(isoDate: string) {
  const d = new Date(`${isoDate}T00:00:00`)
  if (Number.isNaN(d.getTime())) return isoDate
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

function formatListDate(isoOrLabel: string) {
  // Prefer ISO → "3 Dec 2026"; fall back to whatever the API already formatted.
  if (/^\d{4}-\d{2}-\d{2}/.test(isoOrLabel)) {
    const d = new Date(`${isoOrLabel.slice(0, 10)}T00:00:00`)
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    }
  }
  return isoOrLabel
}

function formatHolidayDate(isoDate: string) {
  const d = new Date(`${isoDate}T00:00:00`)
  if (Number.isNaN(d.getTime())) return isoDate
  return d.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

type EmployeeMobileHomeProps = {
  onApplyLeave?: () => void
}

export function EmployeeMobileHome({ onApplyLeave }: EmployeeMobileHomeProps) {
  const { user } = useAuthenticatedUser()
  const employeeId = user?.employeeId?.trim() || ''
  const year = new Date().getFullYear()
  const todayIso = leaveTodayIso()
  const data = useEmployeeDashboardData()

  const balance = useGetLeaveBalanceQuery(
    { employeeId, year },
    { skip: !employeeId },
  )
  const leaveHistory = useGetLeaveHistoryQuery(
    { employeeId, page: 1, limit: 5 },
    { skip: !employeeId },
  )
  const holidays = useGetHolidaysQuery({ year })
  const jobs = useListJobsQuery({
    page: 1,
    limit: JOBS_PAGE_SIZE,
    status: 'PUBLISHED',
    isActive: true,
    sortBy: 'createdAt',
    sortOrder: 'desc',
  })
  const payslips = useListMyPayslipsQuery(undefined, { skip: !employeeId })

  const leaveRemaining = formatBalanceTotal(balance.data?.items)
  const pendingLeaves =
    leaveHistory.data?.items?.filter((item) => item.status === 'Pending').length ?? 0

  const nextHoliday = (holidays.data?.items ?? [])
    .map((h) => ({
      name: h.name ?? h.title ?? 'Holiday',
      date: h.date ?? h.holidayDate ?? '',
    }))
    .filter((h) => h.date && h.date >= todayIso)
    .sort((a, b) => a.date.localeCompare(b.date))[0]

  const openJobsCount = jobs.data?.pagination?.total ?? jobs.data?.items?.length ?? 0
  const openJobs = jobs.data?.items?.slice(0, 3) ?? []

  const hero = data.recentAttendance[0]
  const checkedIn = Boolean(hero?.checkIn && hero.checkIn !== '—')
  const checkedOut = Boolean(hero?.checkOut && hero.checkOut !== '—')
  const heroTime = data.attendanceLoading ? '—' : checkedIn ? hero!.checkIn : '—'
  const heroStatus = !checkedIn
    ? 'Not checked in'
    : checkedOut
      ? `Checked out · ${hero?.status ?? 'Done'}`
      : 'Checked in · Working'
  const ctaLabel = !checkedIn ? 'Check in' : checkedOut ? 'Attendance' : 'Check out'
  const ctaTo = checkedOut || !checkedIn ? '/employee/check-in' : '/employee/check-in'

  const slipItems = (payslips.data?.items ?? []) as Array<{
    id: string
    year: number
    month: number
    cycleDay: number
  }>
  const now = new Date()
  const currentMonthSlip = slipItems.find(
    (slip) => slip.year === now.getFullYear() && slip.month === now.getMonth() + 1,
  )
  const latestPayslip = currentMonthSlip ?? slipItems[0]

  return (
    <div className="pb-2">
      {/* Navy welcome band scrolls with the page (matches design composition). */}
      <EmployeeMobileHeader overlap />

      <div className="relative z-10 -mt-10 space-y-3.5 px-4">
        {/* Attendance hero */}
        <section className={cn(EMP_MOBILE_CARD, 'flex items-center gap-3 px-4 py-4')}>
          <div className="min-w-0 flex-1">
            <p className={EMP_MOBILE_MUTED}>
              Attendance today · {formatShortDay(todayIso)}
            </p>
            <p className="mt-1.5 text-[30px] font-bold leading-none tracking-tight tabular-nums text-[#17213A]">
              {heroTime}
            </p>
            <p className={cn(EMP_MOBILE_MUTED, 'mt-2')}>{heroStatus}</p>
          </div>
          <Link
            to={ctaTo}
            className="inline-flex h-11 shrink-0 items-center justify-center rounded-xl bg-[#0F766E] px-5 text-[14px] font-semibold text-white no-underline shadow-[0_6px_14px_rgba(15,118,110,0.28)] hover:bg-[#115E59]"
          >
            {ctaLabel}
          </Link>
        </section>

        {/* 2×2 KPI cards */}
        <section className="grid grid-cols-2 gap-3">
          <StatCard
            label="Leave balance"
            value={leaveRemaining == null ? '—' : String(leaveRemaining)}
            hint="days remaining"
          />
          <StatCard
            label="Pending requests"
            value={String(pendingLeaves)}
            hint="from leave history"
          />
          <StatCard
            label="Next holiday"
            value={nextHoliday ? `${nextHoliday.name},` : '—'}
            hint={nextHoliday ? formatHolidayDate(nextHoliday.date) : 'No upcoming'}
          />
          <StatCard
            label="Open jobs"
            value={String(openJobsCount)}
            hint="internal openings"
          />
        </section>

        {/* Quick actions */}
        <section className="space-y-2.5 pt-0.5">
          <h2 className={EMP_MOBILE_SECTION_TITLE}>Quick actions</h2>
          <div className="grid grid-cols-4 gap-2.5">
            <QuickAction to="/employee/attendance" icon={Clock3} label="Attendance" />
            <button
              type="button"
              className={cn(
                EMP_MOBILE_CARD_FLAT,
                'flex flex-col items-center gap-2 px-1.5 py-3',
                !onApplyLeave && 'opacity-50',
              )}
              onClick={onApplyLeave}
              disabled={!onApplyLeave}
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-[0.85rem] bg-[#F0FDFA] text-[#0F766E]">
                <Plus className="h-5 w-5" strokeWidth={2} />
              </span>
              <span className="text-center text-[11px] font-semibold leading-tight text-[#17213A]">
                Apply leave
              </span>
            </button>
            <QuickAction to="/employee/profile" icon={UserRound} label="Profile" />
            <QuickAction to="/employee/recruitment/jobs" icon={Briefcase} label="Jobs" />
          </div>
        </section>

        {/* Recent attendance */}
        <ListSection
          title="Recent attendance"
          actionLabel="View all"
          actionTo="/employee/attendance"
        >
          {data.attendanceLoading ? (
            <EmptyRow text="Loading attendance…" />
          ) : data.recentAttendance.length === 0 ? (
            <EmptyRow text="No recent attendance." />
          ) : (
            data.recentAttendance.slice(0, 3).map((row) => {
              const inProgress = !row.checkOut || row.checkOut === '—'
              const status = inProgress ? 'In progress' : row.status
              return (
                <div key={row.key} className="flex items-center gap-3 px-4 py-3.5">
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-semibold text-[#17213A]">
                      {formatListDate(row.date)}
                    </p>
                    <p className={cn(EMP_MOBILE_MUTED, 'mt-0.5')}>
                      {row.checkIn}
                      {row.checkOut && row.checkOut !== '—' ? ` – ${row.checkOut}` : ''}
                    </p>
                  </div>
                  <span
                    className={cn(
                      'shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold',
                      statusPillClass(status),
                    )}
                  >
                    {status}
                  </span>
                </div>
              )
            })
          )}
        </ListSection>

        {/* My leave */}
        <ListSection title="My leave" actionLabel="View all" actionTo="/employee/leave">
          {data.leaveLoading ? (
            <EmptyRow text="Loading leave…" />
          ) : data.leaveRows.length === 0 ? (
            <EmptyRow text="No leave requests yet." />
          ) : (
            data.leaveRows.slice(0, 3).map((row) => (
              <div key={row.key} className="flex items-center gap-3 px-4 py-3.5">
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-semibold text-[#17213A]">{row.typeLabel}</p>
                  <p className={cn(EMP_MOBILE_MUTED, 'mt-0.5')}>{row.dateRange}</p>
                </div>
                <span
                  className={cn(
                    'shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold',
                    statusPillClass(row.status),
                  )}
                >
                  {row.status}
                </span>
              </div>
            ))
          )}
        </ListSection>

        {/* Internal jobs */}
        <ListSection
          title="Internal jobs"
          actionLabel="Browse"
          actionTo="/employee/recruitment/jobs"
        >
          {jobs.isLoading ? (
            <EmptyRow text="Loading jobs…" />
          ) : openJobs.length === 0 ? (
            <EmptyRow text="No open jobs right now." />
          ) : (
            openJobs.map((job) => (
              <div key={job.id} className="flex items-center gap-3 px-4 py-3.5">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-semibold text-[#17213A]">
                    {job.title}
                  </p>
                  <p className={cn(EMP_MOBILE_MUTED, 'mt-0.5')}>
                    {job.department?.name ?? job.location ?? '—'}
                  </p>
                </div>
                <Link
                  to="/employee/recruitment/jobs"
                  className={cn(EMP_MOBILE_LINK, 'shrink-0 no-underline')}
                >
                  Apply
                </Link>
              </div>
            ))
          )}
        </ListSection>

        {/* My payroll */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 px-0.5">
            <h2 className={EMP_MOBILE_SECTION_TITLE}>My payroll</h2>
            <Link to="/employee/payslips" className={cn(EMP_MOBILE_LINK, 'no-underline')}>
              Payslips
            </Link>
          </div>
          <div className={cn(EMP_MOBILE_CARD_FLAT, 'px-4 py-4')}>
            {payslips.isLoading ? (
              <p className={EMP_MOBILE_MUTED}>Loading payslips…</p>
            ) : currentMonthSlip ? (
              <div>
                <p className="text-[14px] font-semibold text-[#17213A]">
                  {currentMonthSlip.month}/{currentMonthSlip.year} · cycle{' '}
                  {currentMonthSlip.cycleDay}
                </p>
                <p className={cn(EMP_MOBILE_MUTED, 'mt-1')}>
                  Tap Payslips to open details
                </p>
              </div>
            ) : latestPayslip ? (
              <div>
                <p className="text-[14px] font-semibold text-[#17213A]">
                  Latest · {latestPayslip.month}/{latestPayslip.year}
                </p>
                <p className={cn(EMP_MOBILE_MUTED, 'mt-1')}>
                  Salary slip not generated this month. It will appear here when HR
                  generates it.
                </p>
              </div>
            ) : (
              <p className="text-[13px] leading-relaxed text-[#667085]">
                Salary slip not generated this month. It will appear here when HR
                generates it.
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}

function StatCard({
  label,
  value,
  hint,
}: {
  label: string
  value: string
  hint: string
}) {
  return (
    <div
      className={cn(
        EMP_MOBILE_CARD_FLAT,
        'flex min-h-[104px] flex-col justify-center px-3.5 py-3.5',
      )}
    >
      <p className={EMP_MOBILE_MUTED}>{label}</p>
      <p className="mt-1.5 truncate text-[22px] font-bold leading-none tracking-tight text-[#17213A]">
        {value}
      </p>
      <p className={cn(EMP_MOBILE_MUTED, 'mt-1.5')}>{hint}</p>
    </div>
  )
}

function QuickAction({
  to,
  icon: Icon,
  label,
}: {
  to: string
  icon: typeof Clock3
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
      <div className={cn(EMP_MOBILE_CARD_FLAT, 'divide-y divide-[#EEF0F6]')}>
        {children}
      </div>
    </section>
  )
}

function EmptyRow({ text }: { text: string }) {
  return <p className={cn(EMP_MOBILE_MUTED, 'px-4 py-5')}>{text}</p>
}

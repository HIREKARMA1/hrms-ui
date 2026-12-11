/**
 * Employee-only My Attendance experience (desktop + mobile).
 * Does not alter HR / superadmin attendance report pages.
 */
import { useEffect, useMemo, useState } from 'react'

import { DatePicker } from '@/components/ui/date-picker'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useAuthenticatedUser } from '@/features/auth/hooks/useAuthenticatedUser'
import { isoDateLocal } from '@/features/biometric/utils/biometricAttendanceDates'
import { WfhPunchCard } from '@/features/wfh/components/WfhPunchCard'
import { RefreshCw } from 'lucide-react'

import { ATTENDANCE_REPORT_SOURCE_OPTIONS } from '../../constants/attendanceReportSourceOptions'
import type { AttendanceReportSource } from '../../constants/attendanceApiAccess'
import { useMyAttendanceReportActive } from '../../hooks/useMyAttendanceReportActive'
import { useAttendanceReportRangeState } from '../../hooks/useAttendanceReportRangeState'
import type { AttendanceDayRecord } from '../../types/api/attendanceReport.types'
import { AttendancePolicyDayDetailDialog } from '../reports/AttendancePolicyDayDetailDialog'
import { AttendanceReportFetchState } from '../reports/AttendanceReportFetchState'
import { MyAttendanceEmployeeStrip } from './MyAttendanceEmployeeStrip'
import { MyAttendanceGreetingBanner } from './MyAttendanceGreetingBanner'
import { MyAttendanceHistoryTable } from './MyAttendanceHistoryTable'
import { MyAttendanceMonthCalendar } from './MyAttendanceMonthCalendar'
import { MyAttendancePeriodGlance } from './MyAttendancePeriodGlance'
import { MyAttendancePunchTimeline } from './MyAttendancePunchTimeline'
import { MyAttendanceQuickActions } from './MyAttendanceQuickActions'
import { MyAttendanceRegularizationPanel } from './MyAttendanceRegularizationPanel'
import { MyAttendanceTabs, type MyAttendanceTabId } from './MyAttendanceTabs'

function startOfMonthIso(date = new Date()): string {
  return isoDateLocal(new Date(date.getFullYear(), date.getMonth(), 1))
}

function parseIsoToDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y || 1970, (m || 1) - 1, d || 1)
}

export function MyAttendancePortal() {
  const { user } = useAuthenticatedUser()
  const [tab, setTab] = useState<MyAttendanceTabId>('overview')
  const { range, setRange, source, setSource, rangeError, singleDay } =
    useAttendanceReportRangeState()
  const { active, days } = useMyAttendanceReportActive(range, source, rangeError, singleDay)

  const todayIso = isoDateLocal(new Date())
  const [selectedDate, setSelectedDate] = useState(todayIso)
  const [calendarMonth, setCalendarMonth] = useState(() => parseIsoToDate(todayIso))
  const [detailDay, setDetailDay] = useState<AttendanceDayRecord | null>(null)

  // Default employee portal to the current month (better for calendar + summary).
  useEffect(() => {
    const fromDate = startOfMonthIso()
    const toDate = todayIso
    setRange({ fromDate, toDate })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount-only default
  }, [])

  const displayName =
    active.data?.employee?.fullName?.trim() ||
    user?.email?.split('@')[0]?.replace(/[._]/g, ' ') ||
    'Employee'

  const selectedDay = useMemo(
    () => days.find((day) => day.date === selectedDate) ?? null,
    [days, selectedDate],
  )

  const showResult = !active.isError && !rangeError && Boolean(active.data)

  const onSelectCalendarDate = (iso: string) => {
    setSelectedDate(iso)
    // Keep the loaded report covering the selected month when possible.
    const monthStart = startOfMonthIso(parseIsoToDate(iso))
    const monthEndCandidate = isoDateLocal(
      new Date(parseIsoToDate(iso).getFullYear(), parseIsoToDate(iso).getMonth() + 1, 0),
    )
    const toDate = monthEndCandidate > todayIso ? todayIso : monthEndCandidate
    if (range.fromDate !== monthStart || range.toDate !== toDate) {
      setRange({ fromDate: monthStart, toDate })
    }
  }

  return (
    <div className="space-y-4 px-4 pb-2 lg:px-0 sm:space-y-5">
      <div className="hidden lg:block">
        <MyAttendanceGreetingBanner displayName={displayName} />
      </div>
      <MyAttendanceTabs value={tab} onChange={setTab} />
      <WfhPunchCard />
      <MyAttendanceEmployeeStrip data={active.data} fallbackName={displayName} />

      {tab !== 'regularization' ? (
        <div className="rounded-[1.25rem] border border-[#E8EBF2] bg-white p-3 shadow-[0_2px_8px_rgba(23,33,58,0.04)] sm:p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_minmax(180px,220px)_auto] lg:items-end">
            <div className="space-y-1">
              <p className="text-xs font-medium text-text-secondary">From</p>
              <DatePicker
                value={range.fromDate}
                onChange={(fromDate) => setRange({ ...range, fromDate })}
                placeholder="From date"
              />
            </div>
            <div className="space-y-1">
              <p className="text-xs font-medium text-text-secondary">To</p>
              <DatePicker
                value={range.toDate}
                onChange={(toDate) => setRange({ ...range, toDate })}
                placeholder="To date"
              />
            </div>
            <div className="space-y-1">
              <p className="text-xs font-medium text-text-secondary">Source</p>
              <Select
                value={source}
                onValueChange={(value) => setSource(value as AttendanceReportSource)}
              >
                <SelectTrigger className="h-11 w-full rounded-xl border-border-soft bg-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ATTENDANCE_REPORT_SOURCE_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button
              type="button"
              className="h-11 rounded-xl bg-teal text-white hover:bg-teal/90"
              disabled={active.isFetching || Boolean(rangeError)}
              onClick={() => void active.refetch()}
            >
              <RefreshCw className={`mr-2 h-4 w-4 ${active.isFetching ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
          <div className="mt-3">
            <AttendanceReportFetchState
              rangeError={rangeError}
              isLoading={active.isFetching && !active.data}
              isError={active.isError}
              error={active.error}
              loadingMessage="Loading your attendance…"
              errorFallback="Could not load your attendance report."
            />
          </div>
        </div>
      ) : null}

      {tab === 'overview' ? (
        <div className="space-y-4 sm:space-y-5">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 lg:items-stretch">
            <MyAttendanceMonthCalendar
              month={calendarMonth}
              onMonthChange={setCalendarMonth}
              selectedDate={selectedDate}
              onSelectDate={onSelectCalendarDate}
              days={days}
            />
            <MyAttendancePunchTimeline day={selectedDay} />
            {/* Desktop period glance (right column); mobile uses compact grid below */}
            <div className="hidden min-h-0 min-w-0 lg:block">
              {showResult ? (
                <MyAttendancePeriodGlance
                  summary={active.data?.summary}
                  fromDate={active.data?.fromDate ?? range.fromDate}
                  toDate={active.data?.toDate ?? range.toDate}
                />
              ) : (
                <MyAttendancePeriodGlance />
              )}
            </div>
          </div>

          <div className="lg:hidden">
            {showResult ? (
              <MyAttendancePeriodGlance
                compact
                summary={active.data?.summary}
                fromDate={active.data?.fromDate ?? range.fromDate}
                toDate={active.data?.toDate ?? range.toDate}
              />
            ) : null}
          </div>

          <MyAttendanceQuickActions
            onOpenHistory={() => setTab('history')}
            onOpenRegularization={() => setTab('regularization')}
          />

          {showResult ? (
            <MyAttendanceHistoryTable
              days={days}
              onDaySelect={(day) => {
                setSelectedDate(day.date)
                setDetailDay(day)
              }}
            />
          ) : null}
        </div>
      ) : null}

      {tab === 'history' ? (
        <div className="space-y-4">
          {showResult ? (
            <MyAttendanceHistoryTable days={days} onDaySelect={setDetailDay} />
          ) : (
            <p className="text-sm text-text-secondary">Load a date range to view history.</p>
          )}
        </div>
      ) : null}

      {tab === 'regularization' ? <MyAttendanceRegularizationPanel /> : null}

      <AttendancePolicyDayDetailDialog
        day={detailDay}
        open={Boolean(detailDay)}
        onOpenChange={(open) => {
          if (!open) setDetailDay(null)
        }}
        timezone={active.data?.timezone}
      />
    </div>
  )
}

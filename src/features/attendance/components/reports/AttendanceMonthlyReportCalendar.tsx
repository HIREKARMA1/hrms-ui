import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Download } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { getApiErrorMessage } from '@/services/api/errors'

import { useAttendanceReportByEmployeeCode, useAttendanceReportByEmployeeId } from '../../hooks/useAttendanceReportQueries'
import type { HrActiveLookup } from '../../hooks/useHrAttendanceReportActive'
import type { AttendanceReportSource } from '../../constants/attendanceApiAccess'
import type { AttendanceDayRecord } from '../../types/api/attendanceReport.types'
import { formatAttendanceTime } from '../../utils/attendanceReportDisplay'
import { buildMonthGridCells, MONTH_GRID_WEEKDAYS } from '@/features/officeCalendar/utils/monthGridUtils'
import { addMonths, toDateKey } from '@/features/officeCalendar/utils/formatOfficeCalendarDate'

type Props = {
  employee: HrActiveLookup
  source: AttendanceReportSource
  initialDate: string
}

function dateKey(year: number, month: number, day: number): string {
  return toDateKey(new Date(year, month, day))
}

function csv(value: unknown): string {
  const raw = String(value ?? '')
  const text = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw
  return `"${text.replaceAll('"', '""')}"`
}

function dayStatus(day?: AttendanceDayRecord): string {
  if (!day) return 'No data'
  if (day.status === 'WORKED_ON_WEEKLY_OFF') return 'Worked on weekly off'
  if (day.status === 'WORKED_ON_HOLIDAY') return 'Worked on holiday'
  return day.status ?? '—'
}

function downloadMonthReport(days: AttendanceDayRecord[], month: Date, employeeName: string) {
  const columns = ['Date', 'Status', 'First in', 'Last out', 'Worked from first punch (minutes)', 'Late (minutes)', 'Overtime (minutes)', 'Weekly off / context', 'Regularised', 'Punches', 'Issues']
  const rows = days.map((day) => [
    day.date,
    dayStatus(day),
    day.checkIn ?? '',
    day.checkOut ?? '',
    day.grossMinutes ?? day.workingMinutes ?? '',
    day.lateMinutes ?? '',
    day.overtimeMinutes ?? '',
    day.status === 'WEEKLY_OFF' || day.status === 'WORKED_ON_WEEKLY_OFF' ? day.dayContext || 'Weekly off' : day.dayContext ?? '',
    day.isRegularised ? 'Yes' : 'No',
    (day.punches ?? []).map((punch) => `${punch.punchType ?? 'PUNCH'} ${punch.punchTime}`).join('; '),
    [...(day.issues ?? []), ...(day.flags ?? [])].join('; '),
  ])
  const content = [columns, ...rows].map((row) => row.map(csv).join(',')).join('\r\n')
  const blob = new Blob([`\uFEFF${content}`], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  const monthLabel = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}`
  anchor.href = url
  anchor.download = `attendance-${employeeName.trim().replace(/\s+/g, '-') || 'employee'}-${monthLabel}.csv`
  anchor.click()
  URL.revokeObjectURL(url)
}

function AttendanceDayCell({ day, dayNumber, inMonth }: { day?: AttendanceDayRecord; dayNumber: number; inMonth: boolean }) {
  const weekOff = day?.status === 'WEEKLY_OFF' || day?.status === 'WORKED_ON_WEEKLY_OFF'
  return (
    <div className={`min-h-32 border-b border-r border-gray-200 p-2 text-left ${!inMonth ? 'bg-gray-100 text-gray-400' : weekOff ? 'bg-slate-100' : 'bg-white'}`}>
      <div className="flex items-start justify-between gap-1">
        <span className="font-semibold text-navy">{dayNumber}</span>
        {day?.isRegularised ? <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">Regularised</span> : null}
      </div>
      {inMonth && day ? (
        <div className="mt-1 space-y-0.5 text-[11px] leading-4 text-text-secondary">
          <div className="font-semibold text-navy">{dayStatus(day)}</div>
          {weekOff ? <div className="font-medium text-slate-700">Week off · {day.dayContext || 'Office week off'}</div> : null}
          {day.dayContext && !weekOff ? <div>{day.dayContext}</div> : null}
          <div>IN {formatAttendanceTime(day.checkIn)} · OUT {formatAttendanceTime(day.checkOut)}</div>
          <div>Worked {day.grossMinutes ?? day.workingMinutes ?? 0}m</div>
          {(day.lateMinutes ?? 0) > 0 || day.status === 'LATE' ? <div className="text-amber-700">Late {day.lateMinutes ?? 0}m</div> : null}
          {(day.overtimeMinutes ?? 0) > 0 ? <div className="text-indigo-700">Overtime {day.overtimeMinutes}m</div> : null}
          {day.punches?.length ? <div className="text-text-secondary">{day.punches.length} punches</div> : null}
          {[...(day.issues ?? []), ...(day.flags ?? [])].length ? (
            <div className="break-words text-slate-600">{[...(day.issues ?? []), ...(day.flags ?? [])].join(', ')}</div>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

export function AttendanceMonthlyReportCalendar({ employee, source, initialDate }: Props) {
  const parsedInitial = new Date(`${initialDate}T12:00:00`)
  const [month, setMonth] = useState(() => new Date(parsedInitial.getFullYear(), parsedInitial.getMonth(), 1))
  const fromDate = dateKey(month.getFullYear(), month.getMonth(), 1)
  const toDate = dateKey(month.getFullYear(), month.getMonth() + 1, 0)
  const codeQuery = useAttendanceReportByEmployeeCode(
    { employeeCode: employee.employeeCode, fromDate, toDate, source },
    { skip: employee.mode !== 'code' },
  )
  const idQuery = useAttendanceReportByEmployeeId(
    { employeeId: employee.employeeId, fromDate, toDate, source },
    { skip: employee.mode !== 'id' },
  )
  const query = employee.mode === 'code' ? codeQuery : idQuery
  const report = query.currentData
  const days = report?.days ?? []
  const byDate = useMemo(() => new Map(days.map((day) => [day.date, day])), [days])
  const cells = useMemo(() => buildMonthGridCells(month, {}), [month])
  const monthLabel = month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
  const employeeName = report?.employee?.fullName || employee.employeeCode || employee.employeeId

  return (
    <section className="overflow-hidden rounded-2xl border border-border-soft bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
        <div>
          <h2 className="text-base font-semibold text-navy">Monthly attendance · {employeeName}</h2>
          <p className="text-sm text-text-secondary">{monthLabel}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" size="sm" variant="outline" aria-label="Previous month" onClick={() => setMonth((current) => addMonths(current, -1))}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button type="button" size="sm" variant="outline" aria-label="Next month" onClick={() => setMonth((current) => addMonths(current, 1))}>
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button type="button" size="sm" disabled={query.isFetching || days.length === 0} onClick={() => downloadMonthReport(days, month, employeeName)}>
            <Download className="mr-2 h-4 w-4" />Download CSV
          </Button>
        </div>
      </div>
      {query.isError ? <p className="px-5 pb-4 text-sm text-rose-700">{getApiErrorMessage(query.error, 'Could not load monthly attendance.')}</p> : null}
      {query.isFetching && days.length === 0 ? <p className="px-5 pb-4 text-sm text-text-secondary">Loading monthly attendance…</p> : null}
      <div className="overflow-x-auto">
        <div className="min-w-[920px]">
          <div className="grid grid-cols-7 border-y border-gray-200 bg-gray-100 text-xs font-semibold text-gray-500">
            {MONTH_GRID_WEEKDAYS.map((weekday) => <div key={weekday} className="px-2 py-2.5">{weekday}</div>)}
          </div>
          <div className="grid grid-cols-7">
            {cells.map((cell) => <AttendanceDayCell key={cell.key} day={byDate.get(cell.key)} dayNumber={cell.date.getDate()} inMonth={cell.inMonth} />)}
          </div>
        </div>
      </div>
      <p className="px-5 py-3 text-xs text-text-secondary">Calendar uses the office Monday-first layout. The download includes status, punch times, worked time, late minutes, overtime, regularisation, and punches.</p>
    </section>
  )
}

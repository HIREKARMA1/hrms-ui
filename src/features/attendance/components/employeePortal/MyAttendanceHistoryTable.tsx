import { Eye } from 'lucide-react'

import { PunchPhotoThumb } from '@/features/wfh/components/PunchPhotoThumb'
import { WfhDayChip } from '@/features/wfh/components/WfhDayChip'
import { cn } from '@/lib/utils'

import type { AttendanceDayRecord } from '../../types/api/attendanceReport.types'
import {
  dayRowKey,
  formatAttendanceDate,
  formatAttendanceTime,
  formatMinutesAsDuration,
  isWebPunchDay,
  mapApiAttendanceStatus,
} from '../../utils/attendanceReportDisplay'
import { AttendancePolicyReportStatusBadge } from '../reports/policyReport/AttendancePolicyReportStatusBadge'
import { MyAttendanceHistoryCards } from './MyAttendanceHistoryCards'

type MyAttendanceHistoryTableProps = {
  days: AttendanceDayRecord[]
  onDaySelect?: (day: AttendanceDayRecord) => void
}

const thClass =
  'whitespace-nowrap bg-[#EEF0F6] px-3 py-2.5 text-left text-[12px] font-semibold text-[#667085] sm:px-4 sm:text-[12.5px]'
const tdClass = 'border-t border-[#E2E6EF] px-3 py-3 align-middle sm:px-4 sm:py-[14px]'

function PunchChips({ day }: { day: AttendanceDayRecord }) {
  const punches = day.punches ?? []
  if (punches.length === 0) return <span className="text-text-secondary">—</span>
  return (
    <div className="flex max-w-[280px] flex-wrap gap-1.5">
      {punches.map((p, i) => (
        <span
          key={`${p.punchTime}-${i}`}
          className="inline-flex items-center gap-1 rounded-lg bg-[#F0FDFA] px-2 py-1 text-xs font-semibold text-[#0F766E]"
        >
          <PunchPhotoThumb url={p.photoUrl} label={p.punchType === 'OUT' ? 'Check-out' : 'Check-in'} />
          <span className="text-[11px] font-bold">
            {isWebPunchDay(day) ? (p.punchType === 'OUT' ? 'WEB OUT' : 'WEB IN') : 'PUNCH'}
          </span>
          {formatAttendanceTime(p.punchTime)}
        </span>
      ))}
    </div>
  )
}

export function MyAttendanceHistoryTable({ days, onDaySelect }: MyAttendanceHistoryTableProps) {
  if (days.length === 0) {
    return (
      <p className="px-1 py-6 text-sm text-text-secondary">No attendance rows in this range.</p>
    )
  }

  return (
    <>
      <div className="lg:hidden">
        <MyAttendanceHistoryCards days={days} onDaySelect={onDaySelect} />
      </div>

      <div className="hidden overflow-x-auto rounded-2xl border border-border-soft bg-white shadow-[0_1px_2px_rgba(23,33,58,0.04)] lg:block">
        <div className="border-b border-border-soft px-4 py-3 sm:px-5">
          <h3 className="text-base font-semibold text-navy">Attendance History</h3>
        </div>
        <table className="min-w-[860px] w-full border-collapse text-sm">
          <thead>
            <tr>
              <th className={thClass}>Date</th>
              <th className={thClass}>Status</th>
              <th className={thClass}>State</th>
              <th className={thClass}>Worked</th>
              <th className={thClass}>Late</th>
              <th className={thClass}>OT</th>
              <th className={thClass}>Punch INs</th>
              <th className={cn(thClass, 'text-right')}>Action</th>
            </tr>
          </thead>
          <tbody>
            {days.map((day, index) => {
              const worked = formatMinutesAsDuration(day.grossMinutes ?? day.workingMinutes)
              const late = formatMinutesAsDuration(day.lateMinutes ?? day.lateAfterGraceMinutes)
              const ot = formatMinutesAsDuration(day.overtimeMinutes)
              return (
                <tr key={dayRowKey(day, index)} className="transition-colors hover:bg-[#F3F4F8]">
                  <td className={tdClass}>
                    <div className="font-semibold text-navy">{formatAttendanceDate(day.date)}</div>
                    {day.weekday ? (
                      <div className="text-[12px] text-text-secondary">{day.weekday}</div>
                    ) : null}
                    {isWebPunchDay(day) ? (
                      <WfhDayChip
                        className="mt-1"
                        title={day.wfh?.reason}
                        client={day.workMode === 'CLIENT_LOCATION'}
                      />
                    ) : null}
                  </td>
                  <td className={tdClass}>
                    <AttendancePolicyReportStatusBadge status={mapApiAttendanceStatus(day.status)} />
                  </td>
                  <td className={cn(tdClass, 'text-text-secondary')}>{day.displayState || '—'}</td>
                  <td className={tdClass}>{worked}</td>
                  <td className={tdClass}>{late}</td>
                  <td className={tdClass}>{ot}</td>
                  <td className={tdClass}>
                    <PunchChips day={day} />
                  </td>
                  <td className={cn(tdClass, 'text-right')}>
                    <button
                      type="button"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-soft text-teal hover:bg-[#F0FDFA]"
                      aria-label={`View ${day.date}`}
                      onClick={() => onDaySelect?.(day)}
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </>
  )
}

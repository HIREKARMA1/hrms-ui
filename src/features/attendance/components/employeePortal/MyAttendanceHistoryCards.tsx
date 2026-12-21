import { Eye, UserRound } from 'lucide-react'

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

type MyAttendanceHistoryCardsProps = {
  days: AttendanceDayRecord[]
  onDaySelect?: (day: AttendanceDayRecord) => void
  title?: string
}

function MetricBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-[#F7F8FC] px-2.5 py-2 text-center">
      <p className="text-[11px] font-medium text-[#667085]">{label}</p>
      <p className="mt-0.5 text-[13px] font-bold tabular-nums text-[#17213A]">{value}</p>
    </div>
  )
}

export function MyAttendanceHistoryCards({
  days,
  onDaySelect,
  title = 'Attendance History',
}: MyAttendanceHistoryCardsProps) {
  if (days.length === 0) {
    return (
      <p className="px-1 py-6 text-sm text-[#667085]">No attendance rows in this range.</p>
    )
  }

  return (
    <section className="space-y-3">
      <h3 className="px-0.5 text-[16px] font-bold text-[#17213A]">{title}</h3>
      <div className="space-y-3">
        {days.map((day, index) => {
          const worked = formatMinutesAsDuration(day.grossMinutes ?? day.workingMinutes)
          const late = formatMinutesAsDuration(day.lateMinutes ?? day.lateAfterGraceMinutes)
          const ot = formatMinutesAsDuration(day.overtimeMinutes)
          const punches = day.punches ?? []
          const status = mapApiAttendanceStatus(day.status)

          return (
            <article
              key={dayRowKey(day, index)}
              className="rounded-[1.25rem] border border-[#E8EBF2] bg-white p-4 shadow-[0_2px_8px_rgba(23,33,58,0.04)]"
            >
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-bold text-[#17213A]">
                    {formatAttendanceDate(day.date)}
                  </p>
                  {day.weekday ? (
                    <p className="mt-0.5 text-[12px] text-[#667085]">{day.weekday}</p>
                  ) : null}
                  {isWebPunchDay(day) ? (
                    <WfhDayChip
                      className="mt-1"
                      title={day.wfh?.reason}
                      client={day.workMode === 'CLIENT_LOCATION'}
                    />
                  ) : null}
                </div>
                <AttendancePolicyReportStatusBadge status={status} />
                <button
                  type="button"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E8EBF2] text-[#0F766E]"
                  aria-label={`View ${day.date}`}
                  onClick={() => onDaySelect?.(day)}
                >
                  {onDaySelect ? <Eye className="h-4 w-4" /> : <UserRound className="h-4 w-4" />}
                </button>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2">
                <MetricBox label="Worked" value={worked} />
                <MetricBox label="Late" value={late} />
                <MetricBox label="OT" value={ot} />
              </div>

              {punches.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {punches.map((punch, punchIndex) => (
                    <span
                      key={`${punch.punchTime}-${punchIndex}`}
                      className={cn(
                        'inline-flex items-center gap-1 rounded-lg bg-[#F0FDFA] px-2 py-1',
                        'text-[11px] font-semibold text-[#0F766E]',
                      )}
                    >
                      <PunchPhotoThumb
                        url={punch.photoUrl}
                        label={punch.punchType === 'OUT' ? 'Check-out' : 'Check-in'}
                      />
                      <span className="text-[10px] font-bold tracking-wide">
                        {isWebPunchDay(day)
                          ? punch.punchType === 'OUT'
                            ? 'WEB OUT'
                            : 'WEB IN'
                          : 'PUNCH'}
                      </span>
                      {formatAttendanceTime(punch.punchTime)}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="mt-3 text-[12px] text-[#98A2B3]">No punches logged</p>
              )}
            </article>
          )
        })}
      </div>
    </section>
  )
}

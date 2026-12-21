import { CalendarDays } from 'lucide-react'

import { WfhDayChip } from '@/features/wfh/components/WfhDayChip'

import type { AttendanceDayRecord } from '../../types/api/attendanceReport.types'
import {
  formatAttendanceDate,
  formatAttendanceTime,
  isWebPunchDay,
} from '../../utils/attendanceReportDisplay'

type MyAttendancePunchTimelineProps = {
  day?: AttendanceDayRecord | null
}

export function MyAttendancePunchTimeline({ day }: MyAttendancePunchTimelineProps) {
  const punches = day?.punches ?? []
  const wfh = isWebPunchDay(day)
  const client = day?.workMode === 'CLIENT_LOCATION'
  const titleDate = day?.date
    ? `${formatAttendanceDate(day.date)}${day.weekday ? `, ${day.weekday}` : ''}`
    : 'Selected day'

  return (
    <section className="flex w-full min-w-0 flex-col overflow-hidden rounded-2xl border border-border-soft bg-white p-4 shadow-[0_1px_2px_rgba(23,33,58,0.04)] lg:h-[460px] sm:p-5">
      <div className="mb-4 flex shrink-0 items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-navy">Daily attendance</h3>
          <p className="mt-0.5 text-xs text-text-secondary sm:text-sm">{titleDate}</p>
          {wfh ? (
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <WfhDayChip client={client} />
              <span className="text-[11px] text-text-secondary">
                Web check-in / check-out with photo
              </span>
            </div>
          ) : null}
        </div>
        <div className="hidden h-14 w-14 items-center justify-center rounded-xl bg-[#F0FDFA] text-teal sm:flex">
          <CalendarDays className="h-7 w-7" aria-hidden />
        </div>
      </div>

      {punches.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border-soft bg-[#FAFBFD] px-4 py-8 text-center text-sm text-text-secondary">
          {wfh ? 'No web check-in recorded for this day.' : 'No punches recorded for this day.'}
        </p>
      ) : (
        <ol className="relative min-h-0 flex-1 space-y-0 overflow-y-auto pl-1 pr-1">
          {punches.map((punch, index) => {
            const isFirst = index === 0
            const isLast = index === punches.length - 1 && punches.length > 1
            const label = wfh
              ? punch.punchType === 'OUT'
                ? 'Web check-out'
                : 'Web check-in'
              : isFirst
                ? 'First In'
                : isLast
                  ? 'Last punch'
                  : 'Punch In'
            return (
              <li key={`${punch.punchTime}-${index}`} className="relative flex gap-3 pb-5 last:pb-0">
                {index < punches.length - 1 ? (
                  <span
                    className="absolute left-[7px] top-3 h-[calc(100%-4px)] w-px bg-border-soft"
                    aria-hidden
                  />
                ) : null}
                <span
                  className={`relative z-[1] mt-1 h-3.5 w-3.5 shrink-0 rounded-full border-2 ${
                    isFirst ? 'border-teal bg-teal' : 'border-teal bg-white'
                  }`}
                  aria-hidden
                />
                <div className="min-w-0 pt-0.5">
                  <p className="text-xs font-medium text-text-secondary">{label}</p>
                  <p className="text-sm font-semibold text-navy">
                    {formatAttendanceTime(punch.punchTime)}
                  </p>
                </div>
                {punch.photoUrl ? (
                  <a
                    href={punch.photoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="ml-auto shrink-0"
                    title={`${label} photo`}
                  >
                    <img
                      src={punch.photoUrl}
                      alt={`${label} photo`}
                      className="h-12 w-12 rounded-lg border border-border-soft object-cover"
                    />
                  </a>
                ) : null}
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}

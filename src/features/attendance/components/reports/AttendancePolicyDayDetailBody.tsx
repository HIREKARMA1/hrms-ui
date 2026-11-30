import { ScrollArea } from '@/components/ui/scroll-area'

import { AttendanceStatusBadge } from '../AttendanceStatusBadge'
import type { AttendanceDayRecord } from '../../types/api/attendanceReport.types'
import {
  formatAttendanceTime,
  formatMinutesAsDuration,
  mapApiAttendanceStatus,
} from '../../utils/attendanceReportDisplay'
import { AttendancePolicyDayPunchesTable } from './AttendancePolicyDayPunchesTable'

type AttendancePolicyDayDetailBodyProps = {
  day: AttendanceDayRecord
}

function DetailMetric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-text-secondary">{label}</p>
      <p className="text-sm font-medium text-navy">{value}</p>
    </div>
  )
}

export function AttendancePolicyDayDetailBody({ day }: AttendancePolicyDayDetailBodyProps) {
  const flags = [...(day.flags ?? []), ...(day.issues ?? [])].filter(
    (flag) => !/^(LUNCH_|TEA_BREAK_)/i.test(flag),
  )

  return (
    <ScrollArea className="max-h-[min(70vh,560px)] pr-3">
      <div className="space-y-5 pb-2">
        <div className="flex flex-wrap items-center gap-2">
          <AttendanceStatusBadge status={mapApiAttendanceStatus(day.status)} />
          {day.rawStatus && day.rawStatus !== day.status ? (
            <span className="text-xs text-text-secondary">Raw: {day.rawStatus}</span>
          ) : null}
          <span className="text-xs text-text-secondary">State: {day.displayState ?? '—'}</span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DetailMetric label="First in" value={formatAttendanceTime(day.checkIn)} />
          <DetailMetric label="Last out" value={formatAttendanceTime(day.checkOut)} />
          <DetailMetric
            label="Worked from first punch"
            value={formatMinutesAsDuration(day.grossMinutes ?? day.workingMinutes)}
          />
          <DetailMetric label="Late" value={formatMinutesAsDuration(day.lateMinutes)} />
          <DetailMetric label="OT" value={formatMinutesAsDuration(day.overtimeMinutes)} />
        </div>

        {flags.length ? (
          <div>
            <h4 className="text-sm font-semibold text-navy">Flags & issues</h4>
            <p className="mt-1 text-sm text-text-secondary">{flags.join(', ')}</p>
          </div>
        ) : null}

        {day.dayContext ? <DetailMetric label="Context" value={day.dayContext} /> : null}

        <div className="space-y-2">
          <h4 className="text-sm font-semibold text-navy">Entire day punch-ins</h4>
          <AttendancePolicyDayPunchesTable punches={day.punches} />
        </div>
      </div>
    </ScrollArea>
  )
}

import {
  Briefcase,
  Calendar,
  CalendarDays,
  CheckCircle2,
  Clock,
  House,
  Timer,
  TrendingUp,
  XCircle,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

import type { AttendanceReportSummary } from '../../types/api/attendanceReport.types'
import { formatMinutesAsDuration } from '../../utils/attendanceReportDisplay'

type MyAttendancePeriodGlanceProps = {
  summary?: AttendanceReportSummary
  fromDate?: string
  toDate?: string
  compact?: boolean
}

type Metric = {
  key: keyof AttendanceReportSummary
  label: string
  formatMinutes?: boolean
  icon: LucideIcon
  tileClass: string
  iconClass: string
}

const METRICS: Metric[] = [
  {
    key: 'presentDays',
    label: 'Present days',
    icon: CheckCircle2,
    tileClass: 'bg-[#E7F6EC]',
    iconClass: 'text-[#16A34A]',
  },
  {
    key: 'absentDays',
    label: 'Absent days',
    icon: XCircle,
    tileClass: 'bg-[#FDEAEA]',
    iconClass: 'text-[#EF4444]',
  },
  {
    key: 'lateDays',
    label: 'Late days',
    icon: Clock,
    tileClass: 'bg-[#FEF3DC]',
    iconClass: 'text-[#B45309]',
  },
  {
    key: 'holidayDays',
    label: 'Holidays',
    icon: Calendar,
    tileClass: 'bg-[#E6EFFE]',
    iconClass: 'text-[#3B82F6]',
  },
  {
    key: 'weeklyOffDays',
    label: 'Weekly offs',
    icon: CalendarDays,
    tileClass: 'bg-[#CCFBF1]',
    iconClass: 'text-[#0F766E]',
  },
  {
    key: 'wfhDays',
    label: 'Work from home',
    icon: House,
    tileClass: 'bg-[#EDE9FE]',
    iconClass: 'text-[#7C3AED]',
  },
  {
    key: 'totalWorkedMinutes',
    label: 'Total worked',
    formatMinutes: true,
    icon: Briefcase,
    tileClass: 'bg-[#CCFBF1]',
    iconClass: 'text-[#0F766E]',
  },
  {
    key: 'totalLateMinutes',
    label: 'Total late',
    formatMinutes: true,
    icon: Timer,
    tileClass: 'bg-[#FEF3DC]',
    iconClass: 'text-[#B45309]',
  },
  {
    key: 'totalOvertimeMinutes',
    label: 'Total OT',
    formatMinutes: true,
    icon: TrendingUp,
    tileClass: 'bg-[#E6EFFE]',
    iconClass: 'text-[#3B82F6]',
  },
]

export function MyAttendancePeriodGlance({
  summary,
  fromDate,
  toDate,
  compact = false,
}: MyAttendancePeriodGlanceProps) {
  if (!summary) {
    return (
      <section className="flex w-full min-w-0 flex-col overflow-hidden rounded-2xl border border-border-soft bg-white p-4 shadow-[0_1px_2px_rgba(23,33,58,0.04)] lg:h-[460px] sm:p-5">
        <h3 className="text-base font-semibold text-navy">Period at a Glance</h3>
        <p className="mt-3 text-sm text-text-secondary">No summary for this range yet.</p>
      </section>
    )
  }

  const rangeLabel =
    fromDate && toDate ? `${fromDate} → ${toDate}` : fromDate ?? toDate ?? null

  return (
    <section
      className={
        compact
          ? 'flex w-full flex-col rounded-2xl border border-border-soft bg-white p-4 shadow-[0_1px_2px_rgba(23,33,58,0.04)] sm:p-5'
          : 'flex w-full min-w-0 flex-col overflow-hidden rounded-2xl border border-border-soft bg-white p-4 shadow-[0_1px_2px_rgba(23,33,58,0.04)] lg:h-[460px] sm:p-5'
      }
    >
      <div className="mb-3 flex shrink-0 flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-semibold text-navy">
          {compact ? 'Period at a glance' : 'Period at a Glance'}
        </h3>
        {rangeLabel ? <p className="text-xs text-text-secondary">{rangeLabel}</p> : null}
      </div>
      <div
        className={
          compact
            ? 'grid grid-cols-2 gap-3'
            : 'grid min-h-0 flex-1 grid-cols-1 gap-3 overflow-y-auto pr-1'
        }
      >
        {(compact
          ? METRICS.filter((metric) => !metric.formatMinutes).slice(0, 5)
          : METRICS
        ).map(({ key, label, formatMinutes, icon: Icon, tileClass, iconClass }) => {
          const value = summary[key]
          if (value === undefined) return null
          const display = formatMinutes ? formatMinutesAsDuration(value) : String(value)
          return (
            <div
              key={key}
              className="flex items-center gap-3 rounded-xl border border-border-soft bg-[#FAFBFD] p-3"
            >
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[11px] ${tileClass}`}
              >
                <Icon className={`h-5 w-5 ${iconClass}`} aria-hidden />
              </div>
              <div className="min-w-0">
                <p className="text-[12px] font-medium text-text-secondary">{label}</p>
                <p className="truncate text-lg font-bold leading-tight text-navy">{display}</p>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}

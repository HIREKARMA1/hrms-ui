import { useMemo } from 'react'

import { Calendar } from '@/components/ui/calendar'
import { cn } from '@/lib/utils'

import type { AttendanceDayRecord } from '../../types/api/attendanceReport.types'
import { mapApiAttendanceStatus } from '../../utils/attendanceReportDisplay'

type MyAttendanceMonthCalendarProps = {
  month: Date
  onMonthChange: (month: Date) => void
  selectedDate: string
  onSelectDate: (isoDate: string) => void
  days: AttendanceDayRecord[]
}

function toIsoLocal(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function statusDotClass(status?: string): string {
  const mapped = mapApiAttendanceStatus(status)
  switch (mapped) {
    case 'Present':
    case 'Late':
      return 'bg-teal'
    case 'In Progress':
      return 'bg-[#F59E0B]'
    case 'Absent':
      return 'bg-[#EF4444]'
    case 'Half-Day':
      return 'bg-[#B45309]'
    case 'On Leave':
    case 'Holiday':
      return 'bg-[#3B82F6]'
    case 'Weekly Off':
      return 'bg-[#0F766E]/50'
    default:
      return 'bg-[#D0D5DD]'
  }
}

export function MyAttendanceMonthCalendar({
  month,
  onMonthChange,
  selectedDate,
  onSelectDate,
  days,
}: MyAttendanceMonthCalendarProps) {
  const byDate = useMemo(() => {
    const map = new Map<string, AttendanceDayRecord>()
    for (const day of days) {
      if (day.date) map.set(day.date, day)
    }
    return map
  }, [days])

  const selected = useMemo(() => {
    const [y, m, d] = selectedDate.split('-').map(Number)
    if (!y || !m || !d) return undefined
    return new Date(y, m - 1, d)
  }, [selectedDate])

  const markedDates = useMemo(
    () =>
      days
        .filter((day) => day.date && day.status)
        .map((day) => {
          const [y, m, d] = day.date!.split('-').map(Number)
          return new Date(y!, m! - 1, d!)
        }),
    [days],
  )

  return (
    <section className="flex w-full min-w-0 flex-col overflow-hidden rounded-2xl border border-border-soft bg-white p-3 shadow-[0_1px_2px_rgba(23,33,58,0.04)] lg:h-[460px] sm:p-4">
      <div className="mb-2 flex shrink-0 items-center justify-between gap-2 px-1">
        <h3 className="text-base font-semibold text-navy">Attendance Calendar</h3>
        {days.some((day) => day.workMode === 'WFH' || day.workMode === 'CLIENT_LOCATION') ? (
          <span className="flex items-center gap-1.5 text-[11px] text-text-secondary">
            <span className="h-3 w-3 rounded-full bg-[#F5F3FF] ring-1 ring-[#C4B5FD]" aria-hidden />
            {days.some((day) => day.workMode === 'CLIENT_LOCATION')
              ? 'Web check-in (WFH / client)'
              : 'Work from home'}
          </span>
        ) : null}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
      <Calendar
        mode="single"
        month={month}
        onMonthChange={onMonthChange}
        selected={selected}
        onSelect={(date) => {
          if (!date) return
          onSelectDate(toIsoLocal(date))
        }}
        modifiers={{ marked: markedDates }}
        className="w-full p-0"
        classNames={{
          months: 'relative flex w-full flex-col',
          month: 'relative w-full space-y-3',
          month_caption: 'relative flex h-8 items-center justify-center px-11',
          caption_label: 'text-sm font-semibold text-navy',
          button_previous: cn(
            'absolute left-0 top-0 z-10 flex h-8 w-8 items-center justify-center rounded-lg border border-border-soft bg-white text-navy shadow-none',
            'hover:bg-muted-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal/40',
          ),
          button_next: cn(
            'absolute right-0 top-0 z-10 flex h-8 w-8 items-center justify-center rounded-lg border border-border-soft bg-white text-navy shadow-none',
            'hover:bg-muted-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal/40',
          ),
          weekdays: 'flex w-full',
          weekday: 'w-full text-center text-[11px] font-semibold uppercase tracking-wide text-text-secondary',
          week: 'mt-1 flex w-full',
          day: 'relative h-10 w-full p-0 text-center',
          day_button: cn(
            'mx-auto flex h-9 w-9 flex-col items-center justify-center rounded-full text-sm font-medium text-navy',
            'hover:bg-[#F0FDFA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal/40',
            'aria-selected:bg-teal aria-selected:text-white aria-selected:hover:bg-teal',
          ),
          selected: '[&_button]:bg-teal [&_button]:text-white',
          today: '[&_button]:font-bold',
        }}
        components={{
          DayButton: ({ day, modifiers, ...buttonProps }) => {
            const iso = toIsoLocal(day.date)
            const record = byDate.get(iso)
            const wfh = record?.workMode === 'WFH' || record?.workMode === 'CLIENT_LOCATION'
            const webTitle =
              record?.workMode === 'CLIENT_LOCATION'
                ? 'Client location'
                : `Work from home${record?.wfh?.reason ? ` — ${record.wfh.reason}` : ''}`
            return (
              <button
                {...buttonProps}
                type="button"
                title={wfh ? webTitle : undefined}
                className={cn(
                  buttonProps.className,
                  wfh && !modifiers.selected && 'bg-[#F5F3FF] ring-1 ring-[#C4B5FD]',
                )}
              >
                <span>{day.date.getDate()}</span>
                {record?.status ? (
                  <span
                    className={cn(
                      'mt-0.5 h-1 w-1 rounded-full',
                      modifiers.selected ? 'bg-white' : statusDotClass(record.status),
                    )}
                    aria-hidden
                  />
                ) : (
                  <span className="mt-0.5 h-1 w-1" aria-hidden />
                )}
              </button>
            )
          },
        }}
      />
      </div>
    </section>
  )
}

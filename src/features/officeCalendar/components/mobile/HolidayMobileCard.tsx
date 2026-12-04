import type { ReactNode } from 'react'

import type { OfficeHoliday } from '../../types/officeCalendar'
import { formatOfficeDate } from '../../utils/formatOfficeCalendarDate'
import { officeCalendarOverviewDayMonth } from '../../utils/officeCalendarOverviewDateParts'

type HolidayMobileCardProps = {
  holiday: OfficeHoliday
  actions?: ReactNode
}

function formatWeekdayLine(isoDate: string): string {
  const parsed = new Date(`${isoDate}T12:00:00`)
  if (Number.isNaN(parsed.getTime())) return formatOfficeDate(isoDate)
  return parsed.toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function HolidayMobileCard({ holiday, actions }: HolidayMobileCardProps) {
  const { day, month } = officeCalendarOverviewDayMonth(holiday.date)

  return (
    <article className="flex items-center gap-3 rounded-[1.25rem] border border-[#E8EBF2] bg-white p-3.5 shadow-[0_2px_8px_rgba(23,33,58,0.04)]">
      <div className="flex h-[52px] w-[52px] shrink-0 flex-col items-center justify-center rounded-xl bg-[#F0FDFA]">
        <span className="text-[16px] font-bold leading-none text-[#0F766E]">{day}</span>
        <span className="mt-1 text-[10px] font-semibold tracking-wide text-[#0F766E] uppercase">
          {month}
        </span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-bold tracking-tight text-[#17213A]">{holiday.name}</p>
        <p className="mt-0.5 text-[12px] text-[#667085]">{formatWeekdayLine(holiday.date)}</p>
        <p className="mt-1 text-[11px] font-medium text-[#98A2B3]">
          {holiday.type}
          {holiday.mandatory ? ' · Mandatory' : ''}
        </p>
      </div>
      {actions ? <div className="shrink-0">{actions}</div> : null}
    </article>
  )
}

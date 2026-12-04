import type { ReactNode } from 'react'

import type { OfficeHoliday } from '../../types/officeCalendar'
import { formatOfficeDate } from '../../utils/formatOfficeCalendarDate'

type HolidayListDetailCardProps = {
  holiday: OfficeHoliday
  actions?: ReactNode
}

export function HolidayListDetailCard({ holiday, actions }: HolidayListDetailCardProps) {
  return (
    <article className="overflow-hidden rounded-[1.25rem] border border-[#E8EBF2] bg-white shadow-[0_2px_8px_rgba(23,33,58,0.04)]">
      <div className="flex items-start justify-between gap-3 p-4">
        <h3 className="min-w-0 text-[16px] font-bold tracking-tight text-[#17213A]">
          {holiday.name}
        </h3>
        <span className="shrink-0 rounded-full bg-[#F0FDFA] px-2.5 py-1 text-[11px] font-semibold text-[#0F766E]">
          Mandatory: {holiday.mandatory ? 'Yes' : 'No'}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-3 border-t border-[#EEF0F6] bg-[#FAFBFD] px-4 py-3">
        <div>
          <p className="text-[11px] font-medium tracking-wide text-[#98A2B3] uppercase">Date</p>
          <p className="mt-0.5 text-[13px] font-semibold text-[#17213A]">
            {formatOfficeDate(holiday.date)}
          </p>
        </div>
        <div>
          <p className="text-[11px] font-medium tracking-wide text-[#98A2B3] uppercase">Type</p>
          <p className="mt-0.5 text-[13px] font-semibold text-[#17213A]">{holiday.type}</p>
        </div>
      </div>
      {actions ? (
        <div className="flex justify-end border-t border-[#EEF0F6] px-3 py-2">{actions}</div>
      ) : null}
    </article>
  )
}

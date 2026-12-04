import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useMemo } from 'react'

import { cn } from '@/lib/utils'

import type { OfficeHoliday } from '../../types/officeCalendar'
import { addMonths, startOfMonth, toDateKey } from '../../utils/formatOfficeCalendarDate'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const

type HolidaysMonthCalendarProps = {
  month: Date
  holidays: OfficeHoliday[]
  selectedDateKey: string | null
  onMonthChange: (next: Date) => void
  onSelectDate: (dateKey: string) => void
}

function buildMonthCells(month: Date): Array<{ key: string; day: number; inMonth: boolean } | null> {
  const start = startOfMonth(month)
  const year = start.getFullYear()
  const monthIndex = start.getMonth()
  const firstWeekday = start.getDay()
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate()
  const cells: Array<{ key: string; day: number; inMonth: boolean } | null> = []

  for (let i = 0; i < firstWeekday; i += 1) cells.push(null)
  for (let day = 1; day <= daysInMonth; day += 1) {
    const key = toDateKey(new Date(year, monthIndex, day))
    cells.push({ key, day, inMonth: true })
  }
  while (cells.length % 7 !== 0) cells.push(null)
  return cells
}

export function HolidaysMonthCalendar({
  month,
  holidays,
  selectedDateKey,
  onMonthChange,
  onSelectDate,
}: HolidaysMonthCalendarProps) {
  const holidayKeys = useMemo(() => new Set(holidays.map((item) => item.date.slice(0, 10))), [holidays])
  const cells = useMemo(() => buildMonthCells(month), [month])
  const title = month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
  const todayKey = toDateKey(new Date())

  return (
    <div className="overflow-hidden rounded-[1.25rem] border border-[#E8EBF2] bg-white shadow-[0_2px_8px_rgba(23,33,58,0.04)]">
      <div className="flex items-center justify-between px-4 py-3">
        <button
          type="button"
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#475467] hover:bg-[#F3F4F8]"
          aria-label="Previous month"
          onClick={() => onMonthChange(addMonths(month, -1))}
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <p className="text-[15px] font-bold text-[#17213A]">{title}</p>
        <button
          type="button"
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#475467] hover:bg-[#F3F4F8]"
          aria-label="Next month"
          onClick={() => onMonthChange(addMonths(month, 1))}
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-y-1 px-2 pb-1 text-center text-[11px] font-semibold text-[#98A2B3]">
        {WEEKDAYS.map((day) => (
          <div key={day} className="py-1">
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-y-1 px-2 pb-3">
        {cells.map((cell, index) => {
          if (!cell) {
            return <div key={`empty-${index}`} className="aspect-square" />
          }
          const hasHoliday = holidayKeys.has(cell.key)
          const selected = selectedDateKey === cell.key
          const isToday = cell.key === todayKey

          return (
            <button
              key={cell.key}
              type="button"
              onClick={() => onSelectDate(cell.key)}
              className={cn(
                'relative mx-auto flex aspect-square w-full max-w-[2.75rem] flex-col items-center justify-center rounded-full text-[13px] font-semibold transition-colors',
                selected
                  ? 'bg-[#CCFBF1] text-[#0F766E]'
                  : isToday
                    ? 'bg-[#F3F4F8] text-[#17213A]'
                    : 'text-[#475467] hover:bg-[#F7F8FC]',
              )}
            >
              {cell.day}
              {hasHoliday ? (
                <span className="absolute bottom-1.5 h-1 w-1 rounded-full bg-[#0F766E]" />
              ) : null}
            </button>
          )
        })}
      </div>
    </div>
  )
}

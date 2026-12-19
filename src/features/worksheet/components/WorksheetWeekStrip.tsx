import { ChevronLeft, ChevronRight } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import {
  addDays,
  formatDurationMinutes,
  formatShortWeekday,
  startOfWeekMonday,
  toDateInputValue,
  weekDates,
} from '../utils/worksheetTime'

type WorksheetWeekStripProps = {
  selectedDate: string
  onSelect: (date: string) => void
  /** Minutes logged per YYYY-MM-DD from API. */
  loggedByDate?: Record<string, number>
  disabledFuture?: boolean
  /** Edit-deadline state for past dates without a submitted EOD. */
  dayMarkers?: Record<string, WorksheetDayMarker>
}

export type WorksheetDayMarker = 'LOCKED' | 'PENDING' | 'OPEN' | 'OFF'

const MARKER_LABEL: Record<WorksheetDayMarker, string> = {
  LOCKED: 'Locked',
  PENDING: 'Requested',
  OPEN: 'Edit open',
  OFF: 'Off',
}

export function WorksheetWeekStrip({
  selectedDate,
  onSelect,
  loggedByDate,
  disabledFuture = true,
  dayMarkers,
}: WorksheetWeekStripProps) {
  const anchor = new Date(`${selectedDate}T12:00:00`)
  const days = weekDates(anchor)
  const today = toDateInputValue(new Date())
  const weekStart = toDateInputValue(days[0])
  const thisWeekStart = toDateInputValue(startOfWeekMonday(new Date()))
  const canGoNext = !disabledFuture || weekStart < thisWeekStart

  const shiftWeek = (deltaDays: number) => {
    const next = addDays(anchor, deltaDays)
    let value = toDateInputValue(next)
    if (disabledFuture && value > today) {
      value = today
    }
    onSelect(value)
  }

  return (
    <div className="flex items-center gap-2">
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="h-10 w-10 shrink-0 rounded-xl border-[#E2E6EF]"
        aria-label="Previous week"
        title="Previous week"
        onClick={() => shiftWeek(-7)}
      >
        <ChevronLeft className="h-4 w-4" />
      </Button>

      <div className="flex min-w-0 flex-1 gap-2 overflow-x-auto pb-1">
        {days.map((day) => {
          const value = toDateInputValue(day)
          const selected = value === selectedDate
          const logged = loggedByDate?.[value] ?? 0
          const marker = dayMarkers?.[value]
          const isFuture = disabledFuture && value > today
          return (
            <button
              key={value}
              type="button"
              disabled={isFuture}
              onClick={() => onSelect(value)}
              className={cn(
                'flex min-w-[72px] flex-1 flex-col items-center gap-1 rounded-2xl border px-2 py-2.5 text-center transition sm:min-w-[88px]',
                selected
                  ? 'border-[#0F766E] bg-[#0F766E] text-white shadow-sm'
                  : isFuture
                    ? 'border-transparent text-[#98A2B3]'
                    : 'border-[#E2E6EF] bg-white text-[#344054] hover:border-[#99F6E4]',
              )}
            >
              <span className="text-[11px] font-medium opacity-90">
                {formatShortWeekday(day)}
              </span>
              <span className="text-lg font-bold leading-none">{day.getDate()}</span>
              <span
                className={cn(
                  'text-[10px] font-semibold',
                  selected
                    ? 'text-white/90'
                    : marker === 'OPEN'
                      ? 'text-[#0F766E]'
                      : marker === 'OFF'
                        ? 'text-[#98A2B3]'
                        : marker
                        ? 'text-[#B45309]'
                        : logged > 0
                          ? 'text-[#0F766E]'
                          : 'text-[#98A2B3]',
                )}
              >
                {logged > 0 && (!marker || marker === 'OFF')
                  ? `${formatDurationMinutes(logged)} logged`
                  : marker
                    ? MARKER_LABEL[marker]
                    : '—'}
              </span>
            </button>
          )
        })}
      </div>

      <Button
        type="button"
        variant="outline"
        size="icon"
        className="h-10 w-10 shrink-0 rounded-xl border-[#E2E6EF]"
        aria-label="Next week"
        title="Next week"
        disabled={!canGoNext}
        onClick={() => shiftWeek(7)}
      >
        <ChevronRight className="h-4 w-4" />
      </Button>
    </div>
  )
}

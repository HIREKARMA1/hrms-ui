/**
 * Combined search + export toolbar on the schedule tab (single filter bar).
 */
import { FileDown, Search, Sheet, X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

import type { OfficeCalendarEventListSource } from '../context/officeCalendarContext'
import { useCalendarExportActions } from '../hooks/useCalendarExportActions'
import { formatCalendarExportMonthLabel } from '../utils/formatCalendarExportMonthLabel'
import { CALENDAR_FILTER_BAR, CALENDAR_MOTION } from './shared/officeCalendarUi'

type OfficeCalendarScheduleToolbarsProps = {
  month: Date
  eventsSource: OfficeCalendarEventListSource
  eventSearchQuery: string
  onEventSearchQueryChange?: (query: string) => void
  eventSearchFetching: boolean
}

const outlineBtn = cn('h-10 rounded-xl', CALENDAR_MOTION)

export function OfficeCalendarScheduleToolbars({
  month,
  eventsSource,
  eventSearchQuery,
  onEventSearchQueryChange,
  eventSearchFetching,
}: OfficeCalendarScheduleToolbarsProps) {
  const useLive = eventsSource === 'api'
  const exportActions = useCalendarExportActions(month)
  const monthLabel = formatCalendarExportMonthLabel(month)

  if (!useLive) return null

  return (
    <div className={cn(CALENDAR_FILTER_BAR, 'flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2 sm:gap-y-3')}>
      <div className="flex w-full min-w-0 flex-col gap-2 sm:max-w-xs sm:flex-1 sm:basis-[14rem]">
        <div className="relative min-h-10 w-full">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-hrms-text-muted" />
          <Input
            type="search"
            value={eventSearchQuery}
            onChange={(e) => onEventSearchQueryChange?.(e.target.value)}
            placeholder="Search events (title, description, location)…"
            className="h-10 w-full rounded-xl pl-9"
            aria-busy={eventSearchFetching}
          />
        </div>
        {eventSearchQuery ? (
          <Button
            type="button"
            variant="outline"
            className={cn(outlineBtn, 'w-full sm:hidden')}
            onClick={() => onEventSearchQueryChange?.('')}
          >
            <X className="h-4 w-4" aria-hidden />
            Clear search
          </Button>
        ) : null}
      </div>
      {eventSearchQuery ? (
        <Button
          type="button"
          variant="outline"
          className={cn(outlineBtn, 'hidden sm:inline-flex')}
          onClick={() => onEventSearchQueryChange?.('')}
        >
          <X className="h-4 w-4" aria-hidden />
          Clear
        </Button>
      ) : null}
      {exportActions.canExport ? (
        <div className="flex w-full min-w-0 flex-col gap-2 sm:ml-auto sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
          <span className="text-sm font-medium text-hrms-text-secondary">Export · {monthLabel}</span>
          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:items-center">
            <Button
              type="button"
              variant="outline"
              className={cn(outlineBtn, 'w-full sm:w-auto')}
              disabled={exportActions.isExporting}
              onClick={exportActions.exportPdf}
            >
              <FileDown className="h-4 w-4" aria-hidden />
              PDF
            </Button>
            <Button
              type="button"
              variant="outline"
              className={cn(outlineBtn, 'w-full sm:w-auto')}
              disabled={exportActions.isExporting}
              onClick={exportActions.exportExcel}
            >
              <Sheet className="h-4 w-4" aria-hidden />
              Excel
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
import { FileDown, Search, Sheet } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { HolidayListRowActions } from '@/components/shared/holidayList/HolidayListRowActions'
import { Button } from '@/components/ui/button'
import {
  isOfficeHolidayTypeNotifiable,
  OFFICE_HOLIDAY_NOTIFY_INELIGIBLE_HINT,
} from '@/features/leave/utils/holidayNotifyEligibility'

import type { OfficeHoliday, OfficeHolidayType } from '../../types/officeCalendar'
import { groupHolidaysByMonth } from '../../utils/groupHolidaysByMonth'
import { startOfMonth } from '../../utils/formatOfficeCalendarDate'
import { OFFICE_HOLIDAY_TYPES } from '../../utils/officeHolidayForm'
import { HolidayListDetailCard } from './HolidayListDetailCard'
import { HolidayMobileCard } from './HolidayMobileCard'
import { HolidaysCreateFab } from './HolidaysCreateFab'
import { HolidaysMonthCalendar } from './HolidaysMonthCalendar'
import { HolidaysViewToggle, type HolidaysViewId } from './HolidaysViewToggle'

type CalendarFileActions = {
  canDownload: boolean
  downloading: boolean
  onDownloadPdf: () => void
  onDownloadExcel: () => void
}

type OfficeCalendarHolidaysMobileViewProps = {
  holidays: OfficeHoliday[]
  holidayYear: number
  onHolidayYearChange: (year: number) => void
  /** Employee/manager browse UI vs HR/admin management UI */
  readOnly: boolean
  canCreate: boolean
  canEdit: boolean
  canDelete: boolean
  canNotify: boolean
  filters: { query: string; type: OfficeHolidayType | 'all' }
  onFiltersChange: (next: { query: string; type: OfficeHolidayType | 'all' }) => void
  totalUnfiltered: number
  onAdd: () => void
  onEdit: (item: OfficeHoliday) => void
  onDelete: (id: string) => void
  onNotify?: (item: OfficeHoliday) => void
  isNotifyLoading?: (holidayId: string) => boolean
  emptyLabel: string
  calendarFile?: CalendarFileActions
}

export function OfficeCalendarHolidaysMobileView({
  holidays,
  holidayYear,
  onHolidayYearChange,
  readOnly,
  canCreate,
  canEdit,
  canDelete,
  canNotify,
  filters,
  onFiltersChange,
  totalUnfiltered,
  onAdd,
  onEdit,
  onDelete,
  onNotify,
  isNotifyLoading,
  emptyLabel,
  calendarFile,
}: OfficeCalendarHolidaysMobileViewProps) {
  const [view, setView] = useState<HolidaysViewId>('list')
  const [month, setMonth] = useState(() =>
    startOfMonth(new Date(holidayYear, new Date().getMonth(), 1)),
  )
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null)

  useEffect(() => {
    setMonth((current) => {
      if (current.getFullYear() === holidayYear) return current
      return startOfMonth(new Date(holidayYear, current.getMonth(), 1))
    })
  }, [holidayYear])

  useEffect(() => {
    const year = month.getFullYear()
    if (year !== holidayYear) onHolidayYearChange(year)
  }, [month, holidayYear, onHolidayYearChange])

  const monthHolidays = useMemo(() => {
    const prefix = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}`
    return holidays.filter((item) => item.date.startsWith(prefix))
  }, [holidays, month])

  const selectedHolidays = useMemo(() => {
    if (!selectedDateKey) return monthHolidays
    const dayMatches = holidays.filter((item) => item.date.slice(0, 10) === selectedDateKey)
    return dayMatches.length > 0 ? dayMatches : monthHolidays
  }, [holidays, monthHolidays, selectedDateKey])

  const monthGroups = useMemo(() => groupHolidaysByMonth(holidays), [holidays])
  const monthLabel = month.toLocaleDateString(undefined, { month: 'long' })
  const showActions = canEdit || canDelete || canNotify

  function renderActions(item: OfficeHoliday) {
    if (!showActions) return null
    return (
      <HolidayListRowActions
        holidayName={item.name}
        onEdit={() => onEdit(item)}
        onDelete={() => onDelete(item.id)}
        showEdit={canEdit}
        showDelete={canDelete}
        showNotify={canNotify && isOfficeHolidayTypeNotifiable(item.type)}
        showNotifyBlocked={canNotify && !isOfficeHolidayTypeNotifiable(item.type)}
        notifyBlockedTitle={OFFICE_HOLIDAY_NOTIFY_INELIGIBLE_HINT}
        onNotify={onNotify ? () => onNotify(item) : undefined}
        notifyLoading={isNotifyLoading?.(item.id) ?? false}
      />
    )
  }

  const yearOptions = Array.from(
    { length: 7 },
    (_, index) => new Date().getFullYear() - 2 + index,
  )

  /** Employee/manager: Calendar/List browse with month-grouped cards */
  if (readOnly) {
    return (
      <div className="space-y-4 lg:hidden">
        <div className="flex justify-end">
          <select
            className="h-10 rounded-xl border border-[#E2E6EF] bg-white px-3 text-sm font-semibold text-[#17213A]"
            value={holidayYear}
            aria-label="Year"
            onChange={(event) => {
              const year = Number(event.target.value)
              onHolidayYearChange(year)
              setMonth(startOfMonth(new Date(year, month.getMonth(), 1)))
            }}
          >
            {yearOptions.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
        </div>

        <HolidaysViewToggle value={view} onChange={setView} />

        {view === 'calendar' ? (
          <>
            <HolidaysMonthCalendar
              month={month}
              holidays={holidays}
              selectedDateKey={selectedDateKey}
              onMonthChange={(next) => {
                setMonth(startOfMonth(next))
                setSelectedDateKey(null)
              }}
              onSelectDate={(key) => {
                setSelectedDateKey((current) => (current === key ? null : key))
              }}
            />
            <div className="space-y-3">
              <h3 className="text-[15px] font-bold text-[#17213A]">Holidays in {monthLabel}</h3>
              {selectedHolidays.length === 0 ? (
                <p className="rounded-[1.25rem] border border-[#E8EBF2] bg-white px-4 py-8 text-center text-sm text-[#667085]">
                  {holidays.length === 0 ? emptyLabel : `No holidays in ${monthLabel}.`}
                </p>
              ) : (
                selectedHolidays.map((item) => (
                  <HolidayMobileCard key={item.id} holiday={item} />
                ))
              )}
            </div>
          </>
        ) : holidays.length === 0 ? (
          <p className="rounded-[1.25rem] border border-[#E8EBF2] bg-white px-4 py-8 text-center text-sm text-[#667085]">
            {emptyLabel}
          </p>
        ) : (
          <div className="space-y-5">
            {monthGroups.map((group) => (
              <div key={group.key} className="space-y-2.5">
                <h3 className="text-[15px] font-bold text-[#17213A]">{group.label}</h3>
                {group.holidays.map((item) => (
                  <HolidayMobileCard key={item.id} holiday={item} />
                ))}
              </div>
            ))}
            <p className="text-center text-[12px] text-[#98A2B3]">
              {holidays.length} {holidays.length === 1 ? 'holiday' : 'holidays'} in {holidayYear}
            </p>
          </div>
        )}
      </div>
    )
  }

  /** HR/Admin: Office Calendar Holidays management list */
  return (
    <div className="space-y-4 lg:hidden">
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#98A2B3]" />
        <input
          type="search"
          placeholder="Search holidays"
          className="h-11 w-full rounded-xl border border-[#E2E6EF] bg-white pr-3 pl-9 text-sm text-[#17213A]"
          value={filters.query}
          onChange={(event) => onFiltersChange({ ...filters, query: event.target.value })}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <select
          className="h-11 rounded-xl border border-[#E2E6EF] bg-white px-3 text-sm font-semibold text-[#17213A]"
          value={holidayYear}
          aria-label="Year"
          onChange={(event) => onHolidayYearChange(Number(event.target.value))}
        >
          {yearOptions.map((year) => (
            <option key={year} value={year}>
              {year}
            </option>
          ))}
        </select>
        <select
          className="h-11 rounded-xl border border-[#E2E6EF] bg-white px-3 text-sm font-semibold text-[#17213A]"
          value={filters.type}
          aria-label="Holiday type"
          onChange={(event) =>
            onFiltersChange({
              ...filters,
              type: event.target.value as OfficeHolidayType | 'all',
            })
          }
        >
          <option value="all">All types</option>
          {OFFICE_HOLIDAY_TYPES.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
      </div>

      {calendarFile?.canDownload ? (
        <div className="grid grid-cols-2 gap-3">
          <Button
            type="button"
            variant="outline"
            className="h-11 rounded-xl border-[#E2E6EF]"
            disabled={calendarFile.downloading}
            onClick={calendarFile.onDownloadPdf}
          >
            <FileDown className="h-4 w-4 text-[#0F766E]" />
            PDF
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-11 rounded-xl border-[#E2E6EF]"
            disabled={calendarFile.downloading}
            onClick={calendarFile.onDownloadExcel}
          >
            <Sheet className="h-4 w-4 text-[#0F766E]" />
            Excel
          </Button>
        </div>
      ) : null}

      <p className="text-[12px] text-[#667085]">
        Showing {holidays.length} of {totalUnfiltered}
      </p>

      {holidays.length === 0 ? (
        <p className="rounded-[1.25rem] border border-[#E8EBF2] bg-white px-4 py-8 text-center text-sm text-[#667085]">
          {emptyLabel}
        </p>
      ) : (
        <div className="space-y-3">
          {holidays.map((item) => (
            <HolidayListDetailCard
              key={item.id}
              holiday={item}
              actions={renderActions(item)}
            />
          ))}
        </div>
      )}

      {canCreate ? (
        <>
          <div className="h-16" aria-hidden />
          <HolidaysCreateFab onClick={onAdd} />
        </>
      ) : null}
    </div>
  )
}

import { useMemo, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { Loader2, Search } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { DatePicker } from '@/components/ui/date-picker'
import { cn } from '@/lib/utils'
import { useOptionalFeatureAccess } from '@/features/rbac/hooks/useFeatureAccess'

import {
  getWorksheetErrorMessage,
  useListEmployeeWorksheetDaysQuery,
  useListWorksheetEmployeesQuery,
} from '../api/worksheetsApi'
import type { WorksheetDay } from '../api/worksheetsApi.types'
import { WorksheetDayStatusBadge } from '../components/WorksheetStatusBadge'
import { WorksheetSlotTimeline } from '../components/WorksheetSlotTimeline'
import {
  formatDurationMinutes,
  formatLongDayLabel,
  parseDateInput,
  toDateInputValue,
} from '../utils/worksheetTime'

function worksheetBasePath(pathname: string) {
  if (pathname.startsWith('/superadmin')) return '/superadmin/worksheet'
  if (pathname.startsWith('/hradmin')) return '/hradmin/worksheet'
  return '/manager/worksheet'
}

type DateMode = 'single' | 'multiple'

export function WorksheetTeamPage() {
  const { pathname } = useLocation()
  const { employeeId } = useParams()
  const basePath = worksheetBasePath(pathname)
  const { canAccess } = useOptionalFeatureAccess()
  const isOrg = canAccess('worksheet.readAll')
  const today = toDateInputValue(new Date())

  const [search, setSearch] = useState('')
  const [dateMode, setDateMode] = useState<DateMode>('multiple')
  const [selectedDate, setSelectedDate] = useState(today)
  const [selectedDates, setSelectedDates] = useState<string[]>([today])

  const activeDates = useMemo(() => {
    if (dateMode === 'single') {
      return selectedDate ? [selectedDate] : []
    }
    return [...selectedDates].sort((a, b) => b.localeCompare(a))
  }, [dateMode, selectedDate, selectedDates])

  const queryRange = useMemo(() => {
    if (activeDates.length === 0) {
      return { from: today, to: today }
    }
    const sorted = [...activeDates].sort()
    return { from: sorted[0], to: sorted[sorted.length - 1] }
  }, [activeDates, today])

  const { data: employeesData, isLoading: employeesLoading } =
    useListWorksheetEmployeesQuery({ search: search.trim() || undefined })

  const {
    data: daysData,
    isLoading: daysLoading,
    isFetching: daysFetching,
    isError: daysError,
    error: daysErr,
    refetch: refetchDays,
  } = useListEmployeeWorksheetDaysQuery(
    {
      employeeId: employeeId ?? '',
      from: queryRange.from,
      to: queryRange.to,
    },
    { skip: !employeeId || activeDates.length === 0 },
  )

  const selectedEmployee = useMemo(
    () => employeesData?.items.find((row) => row.id === employeeId),
    [employeesData?.items, employeeId],
  )

  const dayByDate = useMemo(() => {
    const map = new Map<string, WorksheetDay>()
    for (const item of daysData?.items ?? []) {
      map.set(item.workDate, item)
    }
    return map
  }, [daysData?.items])

  const visibleDays = useMemo(() => {
    return activeDates.map((date) => ({
      date,
      day: dayByDate.get(date) ?? null,
    }))
  }, [activeDates, dayByDate])

  const selectionSummary = useMemo(() => {
    let submitted = 0
    let draft = 0
    let missing = 0
    let totalMinutes = 0
    for (const { date, day } of visibleDays) {
      if (!day) {
        if (date <= today) missing += 1
        continue
      }
      totalMinutes += day.filledMinutes
      if (day.status === 'SUBMITTED') submitted += 1
      else if (day.filledMinutes > 0) draft += 1
      else if (date <= today) missing += 1
      else draft += 1
    }
    return { submitted, draft, missing, totalMinutes }
  }, [visibleDays, today])

  const switchMode = (mode: DateMode) => {
    setDateMode(mode)
    if (mode === 'single') {
      setSelectedDate(selectedDates[0] ?? selectedDate ?? today)
    } else {
      const next = selectedDate || today
      setSelectedDates((current) => (current.includes(next) ? current : [next]))
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold text-[#17213A]">
          {isOrg ? 'Team worksheets' : 'Department worksheets'}
        </h1>
        <p className="text-sm text-[#667085]">
          View-only. Pick one date or multiple dates to review EOD updates.
        </p>
      </header>

      <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
        <aside className="rounded-2xl border border-[#E2E6EF] bg-white p-3 shadow-sm">
          <div className="relative mb-3">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#98A2B3]" />
            <input
              className="w-full rounded-xl border border-[#E2E6EF] py-2 pr-3 pl-9 text-sm"
              placeholder="Search employees"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          {employeesLoading ? (
            <div className="flex items-center gap-2 p-2 text-sm text-[#667085]">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading…
            </div>
          ) : (
            <ul className="max-h-[70vh] space-y-1 overflow-y-auto">
              {(employeesData?.items ?? []).map((employee) => {
                const active = employee.id === employeeId
                return (
                  <li key={employee.id}>
                    <Link
                      to={`${basePath}/team/${employee.id}`}
                      className={cn(
                        'block rounded-xl px-3 py-2 text-sm',
                        active
                          ? 'bg-[#F0FDFA] font-semibold text-[#0F766E]'
                          : 'text-[#344054] hover:bg-[#F8FAFC]',
                      )}
                    >
                      <p>
                        {employee.firstName} {employee.lastName}
                      </p>
                      <p className="text-xs text-[#98A2B3]">
                        {employee.employeeCode}
                        {employee.departmentName ? ` · ${employee.departmentName}` : ''}
                      </p>
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </aside>

        <section className="space-y-4">
          {!employeeId ? (
            <div className="rounded-2xl border border-dashed border-[#E2E6EF] bg-white p-8 text-center text-sm text-[#667085]">
              Select an employee to view their worksheet.
            </div>
          ) : (
            <>
              <div className="space-y-3 rounded-2xl border border-[#E2E6EF] bg-white p-4 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-lg font-semibold text-[#17213A]">
                      {selectedEmployee
                        ? `${selectedEmployee.firstName} ${selectedEmployee.lastName}`
                        : 'Employee'}
                    </p>
                    <p className="text-sm text-[#667085]">
                      {dateMode === 'single'
                        ? formatLongDayLabel(parseDateInput(selectedDate))
                        : activeDates.length === 0
                          ? 'No dates selected'
                          : `${activeDates.length} date${activeDates.length === 1 ? '' : 's'} selected`}
                    </p>
                  </div>
                  <div className="inline-flex rounded-xl bg-[#F2F4F7] p-1">
                    <button
                      type="button"
                      onClick={() => switchMode('single')}
                      className={cn(
                        'rounded-lg px-3 py-1.5 text-xs font-semibold',
                        dateMode === 'single'
                          ? 'bg-white text-[#0F766E] shadow-sm'
                          : 'text-[#667085]',
                      )}
                    >
                      Single date
                    </button>
                    <button
                      type="button"
                      onClick={() => switchMode('multiple')}
                      className={cn(
                        'rounded-lg px-3 py-1.5 text-xs font-semibold',
                        dateMode === 'multiple'
                          ? 'bg-white text-[#0F766E] shadow-sm'
                          : 'text-[#667085]',
                      )}
                    >
                      Multi date
                    </button>
                  </div>
                </div>

                <div className="max-w-sm">
                  {dateMode === 'single' ? (
                    <DatePicker
                      mode="single"
                      value={selectedDate}
                      onChange={setSelectedDate}
                      maxDate={today}
                      placeholder="Select date"
                    />
                  ) : (
                    <DatePicker
                      mode="multiple"
                      values={selectedDates}
                      onValuesChange={setSelectedDates}
                      maxDate={today}
                      placeholder="Select one or more dates"
                    />
                  )}
                </div>

                {dateMode === 'multiple' && selectedDates.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {[...selectedDates]
                      .sort((a, b) => b.localeCompare(a))
                      .map((date) => (
                        <button
                          key={date}
                          type="button"
                          onClick={() =>
                            setSelectedDates((current) =>
                              current.filter((item) => item !== date),
                            )
                          }
                          className="rounded-full border border-[#CCFBF1] bg-[#F0FDFA] px-3 py-1 text-xs font-semibold text-[#0F766E]"
                          title="Remove date"
                        >
                          {formatLongDayLabel(parseDateInput(date))} ×
                        </button>
                      ))}
                  </div>
                ) : null}
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  {
                    label: 'Selected days',
                    value: activeDates.length,
                    className: 'text-[#17213A]',
                  },
                  {
                    label: 'Submitted',
                    value: selectionSummary.submitted,
                    className: 'text-[#15803D]',
                  },
                  {
                    label: 'Missing',
                    value: selectionSummary.missing,
                    className: 'text-[#B91C1C]',
                  },
                  {
                    label: 'Logged',
                    value: formatDurationMinutes(selectionSummary.totalMinutes),
                    className: 'text-[#0F766E]',
                  },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-2xl border border-[#E2E6EF] bg-white px-3 py-3 text-center shadow-sm"
                  >
                    <p className={cn('text-lg font-bold', stat.className)}>{stat.value}</p>
                    <p className="text-[11px] text-[#667085]">{stat.label}</p>
                  </div>
                ))}
              </div>

              {activeDates.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#E2E6EF] bg-white p-8 text-center text-sm text-[#667085]">
                  Select at least one date to view EOD updates.
                </div>
              ) : daysLoading ? (
                <div className="flex items-center gap-2 text-sm text-[#667085]">
                  <Loader2 className="h-4 w-4 animate-spin" /> Loading worksheets…
                </div>
              ) : daysError ? (
                <div className="space-y-2 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                  <p>
                    {getWorksheetErrorMessage(
                      daysErr,
                      'Could not load worksheets for the selected dates.',
                    )}
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void refetchDays()}
                  >
                    Retry
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {daysFetching ? (
                    <p className="inline-flex items-center gap-1 text-xs text-[#667085]">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" /> Refreshing…
                    </p>
                  ) : null}
                  {visibleDays.map(({ date, day }) => (
                    <article
                      key={date}
                      className="space-y-3 rounded-2xl border border-[#E2E6EF] bg-white p-4 shadow-sm"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-[#17213A]">
                            {formatLongDayLabel(parseDateInput(date))}
                          </p>
                          <p className="text-xs text-[#667085]">
                            {day
                              ? `${formatDurationMinutes(day.filledMinutes)} logged`
                              : 'No worksheet logged'}
                          </p>
                        </div>
                        <WorksheetDayStatusBadge
                          status={
                            day?.status === 'SUBMITTED'
                              ? 'SUBMITTED'
                              : day && day.filledMinutes > 0
                                ? 'DRAFT'
                                : 'MISSING'
                          }
                        />
                      </div>
                      {day?.summary ? (
                        <p className="rounded-xl bg-[#F8FAFC] px-3 py-2 text-sm text-[#344054]">
                          {day.summary}
                        </p>
                      ) : null}
                      {day && day.slots.length > 0 ? (
                        <WorksheetSlotTimeline slots={day.slots} readOnly />
                      ) : (
                        <p className="text-sm text-[#98A2B3]">No updates for this date.</p>
                      )}
                    </article>
                  ))}
                </div>
              )}

              <Button type="button" variant="outline" asChild>
                <Link to={`${basePath}`}>My worksheet</Link>
              </Button>
            </>
          )}
        </section>
      </div>
    </div>
  )
}

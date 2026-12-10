import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ChevronDown, Loader2, Search } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useOptionalFeatureAccess } from '@/features/rbac/hooks/useFeatureAccess'

import {
  useListEmployeeWorksheetDaysQuery,
  useListWorksheetEmployeesQuery,
} from '../api/worksheetsApi'
import type { WorksheetDay } from '../api/worksheetsApi.types'
import { WorksheetTeamEodPanel } from '../components/WorksheetTeamEodPanel'
import { toDateInputValue } from '../utils/worksheetTime'

function worksheetBasePath(pathname: string) {
  if (pathname.startsWith('/superadmin')) return '/superadmin/worksheet'
  if (pathname.startsWith('/hradmin')) return '/hradmin/worksheet'
  return '/manager/worksheet'
}

type DateMode = 'single' | 'multiple'

export function WorksheetTeamPage() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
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

  const eodPanelProps = {
    basePath,
    selectedEmployee,
    dateMode,
    onSwitchMode: switchMode,
    selectedDate,
    onSelectedDateChange: setSelectedDate,
    selectedDates,
    onSelectedDatesChange: setSelectedDates,
    today,
    activeDates,
    visibleDays,
    selectionSummary,
    daysLoading,
    daysFetching,
    daysError,
    daysErr,
    onRetryDays: () => void refetchDays(),
  }

  const toggleMobileEmployee = (id: string) => {
    if (employeeId === id) {
      navigate(`${basePath}/team`)
      return
    }
    navigate(`${basePath}/team/${id}`)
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
            <ul className="space-y-1 lg:max-h-[70vh] lg:overflow-y-auto">
              {(employeesData?.items ?? []).map((employee) => {
                const active = employee.id === employeeId
                const expanded = active
                return (
                  <li
                    key={employee.id}
                    className={cn(
                      'overflow-hidden rounded-xl border border-transparent',
                      expanded && 'border-[#99F6E4] bg-[#F0FDFA]/40 lg:border-transparent lg:bg-transparent',
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => toggleMobileEmployee(employee.id)}
                      className={cn(
                        'flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm lg:hidden',
                        active
                          ? 'bg-[#F0FDFA] font-semibold text-[#0F766E]'
                          : 'text-[#344054] hover:bg-[#F8FAFC]',
                      )}
                      aria-expanded={expanded}
                    >
                      <span className="min-w-0 flex-1">
                        <p>
                          {employee.firstName} {employee.lastName}
                        </p>
                        <p className="text-xs font-normal text-[#98A2B3]">
                          {employee.employeeCode}
                          {employee.departmentName ? ` · ${employee.departmentName}` : ''}
                        </p>
                      </span>
                      <ChevronDown
                        className={cn(
                          'h-4 w-4 shrink-0 text-[#0F766E] transition-transform',
                          expanded && 'rotate-180',
                        )}
                        aria-hidden
                      />
                    </button>

                    <Link
                      to={`${basePath}/team/${employee.id}`}
                      className={cn(
                        'hidden rounded-xl px-3 py-2 text-sm lg:block',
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

                    {expanded ? (
                      <div className="border-t border-[#CCFBF1] px-2 pb-3 lg:hidden">
                        <WorksheetTeamEodPanel {...eodPanelProps} compact />
                      </div>
                    ) : null}
                  </li>
                )
              })}
            </ul>
          )}
        </aside>

        <section className="hidden space-y-4 lg:block">
          {!employeeId ? (
            <div className="rounded-2xl border border-dashed border-[#E2E6EF] bg-white p-8 text-center text-sm text-[#667085]">
              Select an employee to view their worksheet.
            </div>
          ) : (
            <WorksheetTeamEodPanel {...eodPanelProps} />
          )}
        </section>
      </div>

      <div className="lg:hidden">
        <Button type="button" variant="outline" className="w-full" asChild>
          <Link to={basePath}>My worksheet</Link>
        </Button>
      </div>
    </div>
  )
}
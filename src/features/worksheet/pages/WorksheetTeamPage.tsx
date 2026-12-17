import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { Eye, MoreHorizontal, Search } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { DatePicker } from '@/components/ui/date-picker'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'
import { useOptionalFeatureAccess } from '@/features/rbac/hooks/useFeatureAccess'
import { getApiErrorMessage } from '@/services/api/errors'

import {
  useListEmployeeWorksheetDaysQuery,
  useListWorksheetEmployeesQuery,
} from '../api/worksheetsApi'
import type { WorksheetDay, WorksheetEmployeeBrief } from '../api/worksheetsApi.types'
import { WorksheetTeamEodPanel } from '../components/WorksheetTeamEodPanel'
import { toDateInputValue } from '../utils/worksheetTime'

function worksheetBasePath(pathname: string) {
  if (pathname.startsWith('/superadmin')) return '/superadmin/worksheet'
  if (pathname.startsWith('/hradmin')) return '/hradmin/worksheet'
  return '/manager/worksheet'
}

type WorksheetTeamLocationState = {
  worksheetEmployee?: WorksheetEmployeeBrief
}

type DateMode = 'single' | 'multiple'

export function WorksheetTeamPage() {
  const { pathname, state: locationState } = useLocation()
  const navigate = useNavigate()
  const { employeeId } = useParams()
  const basePath = worksheetBasePath(pathname)
  const teamPath = `${basePath}/team`
  const navEmployee = (locationState as WorksheetTeamLocationState | null)?.worksheetEmployee
  const { canAccess } = useOptionalFeatureAccess()
  const isOrg = canAccess('worksheet.readAll')
  const canSettings = canAccess('worksheet.settings')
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

  const {
    data: employeesData,
    isLoading: employeesLoading,
    isError: employeesError,
    error: employeesErr,
    refetch: refetchEmployees,
  } = useListWorksheetEmployeesQuery({ search: search.trim() || undefined })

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

  const employees = employeesData?.items ?? []

  const selectedEmployee = useMemo(() => {
    if (!employeeId) return undefined
    const fromList = employees.find((row) => row.id === employeeId)
    if (fromList) return fromList
    if (navEmployee?.id === employeeId) return navEmployee
    return undefined
  }, [employeeId, employees, navEmployee])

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

  const openEmployee = (employee: WorksheetEmployeeBrief) => {
    navigate(`${teamPath}/${employee.id}`, { state: { worksheetEmployee: employee } })
  }

  const backToList = () => {
    navigate(teamPath)
  }

  const showingDetail = Boolean(employeeId)

  const eodPanelProps = {
    basePath,
    selectedEmployee,
    hideDateControls: true,
    onBack: backToList,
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

  const tabClass = (active: boolean) =>
    cn(
      'rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors sm:text-sm',
      active ? 'bg-white text-[#0F766E] shadow-sm' : 'text-[#667085] hover:text-[#17213A]',
    )

  return (
    <div className="mx-auto flex w-full max-w-[1100px] flex-col gap-6">
      <div>
        <div className="mb-2 flex flex-wrap gap-2">
          <Badge variant="success">Live worksheets</Badge>
          <Badge variant="secondary">{isOrg ? 'Organization roster' : 'Department roster'}</Badge>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-navy">
          {isOrg ? 'Team Worksheets' : 'Department Worksheets'}
        </h1>
        <p className="mt-1 text-sm text-text-secondary">
          View and manage employee EOD worksheets. Select an employee and date to review submitted
          updates.
        </p>
      </div>

      <nav
        className="inline-flex w-fit max-w-full flex-wrap rounded-xl bg-[#F2F4F7] p-1"
        aria-label="Worksheet sections"
      >
        <Link to={basePath} className={tabClass(pathname === basePath || pathname === `${basePath}/`)}>
          My Worksheet
        </Link>
        <Link
          to={teamPath}
          className={tabClass(pathname === teamPath || pathname.startsWith(`${teamPath}/`))}
          aria-current={pathname === teamPath || pathname.startsWith(`${teamPath}/`) ? 'page' : undefined}
        >
          {isOrg ? 'All Worksheets' : 'Team Worksheets'}
        </Link>
        {canSettings ? (
          <Link
            to={`${basePath}/settings`}
            className={tabClass(pathname.startsWith(`${basePath}/settings`))}
          >
            Worksheet Settings
          </Link>
        ) : null}
      </nav>

      <div className="rounded-2xl border border-border-soft bg-white p-4 shadow-sm">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_auto_minmax(0,1fr)] lg:items-end">
          <label className="relative block min-w-0">
            <span className="mb-1.5 block text-xs font-medium text-slate-500">
              Search employee
            </span>
            <Search className="pointer-events-none absolute bottom-2.5 left-3 h-4 w-4 text-slate-400" />
            <Input
              className="pl-9"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by employee name or employee code"
            />
          </label>

          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-slate-500">Date mode</span>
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

          <div className="min-w-0 space-y-1.5">
            <span className="block text-xs font-medium text-slate-500">
              {dateMode === 'single' ? 'Worksheet date' : 'Worksheet dates'}
            </span>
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
        </div>

        {dateMode === 'multiple' && selectedDates.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {[...selectedDates]
              .sort((a, b) => b.localeCompare(a))
              .map((date) => (
                <button
                  key={date}
                  type="button"
                  onClick={() => setSelectedDates(selectedDates.filter((item) => item !== date))}
                  className="rounded-full border border-[#CCFBF1] bg-[#F0FDFA] px-3 py-1 text-xs font-semibold text-[#0F766E]"
                  title="Remove date"
                >
                  {date} ×
                </button>
              ))}
          </div>
        ) : null}
      </div>

      {employeesError ? (
        <div className="space-y-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
          <p>{getApiErrorMessage(employeesErr, 'Could not load worksheet employees.')}</p>
          <Button type="button" variant="outline" size="sm" onClick={() => void refetchEmployees()}>
            Retry
          </Button>
        </div>
      ) : null}

      {showingDetail ? (
        <WorksheetTeamEodPanel {...eodPanelProps} compact={false} />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border-soft bg-white shadow-sm">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Employee</TableHead>
                <TableHead>Employee Code</TableHead>
                <TableHead>Department</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {employeesLoading ? (
                <TableRow>
                  <TableCell colSpan={4}>
                    <Skeleton className="h-10 w-full" />
                  </TableCell>
                </TableRow>
              ) : null}
              {!employeesLoading && employees.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="py-10 text-center text-sm text-slate-500">
                    {search.trim()
                      ? 'No employees match this search.'
                      : 'No employees available for worksheet review.'}
                  </TableCell>
                </TableRow>
              ) : null}
              {!employeesLoading
                ? employees.map((employee) => {
                    const name = `${employee.firstName} ${employee.lastName}`.trim()
                    return (
                      <TableRow key={employee.id}>
                        <TableCell>
                          <p className="font-medium text-navy">{name || '—'}</p>
                          <p className="text-xs text-text-secondary">{employee.email}</p>
                        </TableCell>
                        <TableCell className="text-sm text-text-secondary">
                          {employee.employeeCode || '—'}
                        </TableCell>
                        <TableCell className="text-sm text-text-secondary">
                          {employee.departmentName || '—'}
                        </TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                aria-label={`Actions for ${name || employee.employeeCode}`}
                              >
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48">
                              <DropdownMenuItem onClick={() => openEmployee(employee)}>
                                <Eye className="mr-2 h-4 w-4" />
                                View worksheet
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    )
                  })
                : null}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}

import { ChevronLeft, ChevronRight, Download, Loader2, Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useListDepartmentsQuery } from '@/features/organization/api/departmentsApi'
import { downloadBlob } from '@/features/payroll/utils/downloadBlob'
import { useOptionalFeatureAccess } from '@/features/rbac/hooks/useFeatureAccess'
import { cn } from '@/lib/utils'

import {
  getWorksheetErrorMessage,
  useExportWorksheetGridMutation,
  useGetWorksheetEditRequestSummaryQuery,
  useGetWorksheetGridQuery,
} from '../api/worksheetsApi'
import type { WorksheetGridQuery } from '../api/worksheetsApi.types'
import { WorksheetEodDetailDialog } from '../components/WorksheetEodDetailDialog'
import { WorksheetMonthGrid } from '../components/WorksheetMonthGrid'
import { formatLongDayLabel, parseDateInput, toDateInputValue } from '../utils/worksheetTime'

function worksheetBasePath(pathname: string) {
  if (pathname.startsWith('/superadmin')) return '/superadmin/worksheet'
  if (pathname.startsWith('/hradmin')) return '/hradmin/worksheet'
  return '/manager/worksheet'
}

type Segment = 'first' | 'second' | 'full'
type StatusFilter = 'ALL' | 'SUBMITTED' | 'DRAFT' | 'MISSING'

const ALL = 'ALL'

function segmentRange(year: number, month: number, segment: Segment) {
  const last = new Date(year, month + 1, 0).getDate()
  const startDay = segment === 'second' ? 16 : 1
  const endDay = segment === 'first' ? 15 : last
  return {
    from: toDateInputValue(new Date(year, month, startDay)),
    to: toDateInputValue(new Date(year, month, endDay)),
    lastDay: last,
  }
}

export function WorksheetTeamPage() {
  const { pathname } = useLocation()
  const basePath = worksheetBasePath(pathname)
  const teamPath = `${basePath}/team`
  const { canAccess } = useOptionalFeatureAccess()
  const isOrg = canAccess('worksheet.readAll')
  const showMyWorksheetLink = !pathname.startsWith('/superadmin')
  const canSettings = canAccess('worksheet.settings')

  const now = new Date()
  const [cursor, setCursor] = useState({ year: now.getFullYear(), month: now.getMonth() })
  const [segment, setSegment] = useState<Segment>(now.getDate() <= 15 ? 'first' : 'second')
  const [departmentId, setDepartmentId] = useState<string>(ALL)
  const [status, setStatus] = useState<StatusFilter>(ALL)
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<{ index: number; date: string } | null>(null)
  const [exportError, setExportError] = useState<string | null>(null)

  useEffect(() => {
    const handle = window.setTimeout(() => setSearch(searchInput.trim()), 300)
    return () => window.clearTimeout(handle)
  }, [searchInput])

  const isCurrentMonth = cursor.year === now.getFullYear() && cursor.month === now.getMonth()
  const secondHalfStarted = !isCurrentMonth || now.getDate() >= 16
  const effectiveSegment: Segment = segment === 'second' && !secondHalfStarted ? 'first' : segment
  const range = segmentRange(cursor.year, cursor.month, effectiveSegment)

  const query: WorksheetGridQuery = {
    from: range.from,
    to: range.to,
    departmentId: departmentId === ALL ? undefined : departmentId,
    status: status === ALL ? undefined : status,
    search: search || undefined,
  }
  const grid = useGetWorksheetGridQuery(query)
  const [exportGrid, exportState] = useExportWorksheetGridMutation()
  const departmentsQuery = useListDepartmentsQuery(
    { isActive: true, limit: 100, page: 1 },
    { skip: !isOrg },
  )
  const requestSummary = useGetWorksheetEditRequestSummaryQuery(undefined, { skip: !isOrg })

  const monthLabel = new Date(cursor.year, cursor.month, 1).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  })
  const employees = useMemo(() => grid.data?.employees ?? [], [grid.data?.employees])
  const summary = grid.data?.summary
  const focusLabel = summary?.focusDate
    ? formatLongDayLabel(parseDateInput(summary.focusDate))
    : '—'

  const shiftMonth = (delta: number) => {
    setCursor((current) => {
      const next = new Date(current.year, current.month + delta, 1)
      return { year: next.getFullYear(), month: next.getMonth() }
    })
    setSegment(delta < 0 ? 'full' : 'first')
  }

  const handleExport = async () => {
    setExportError(null)
    try {
      const blob = await exportGrid(query).unwrap()
      downloadBlob(blob, `worksheets_${query.from}_to_${query.to}.xlsx`)
    } catch (error) {
      setExportError(getWorksheetErrorMessage(error, 'Could not export worksheets.'))
    }
  }

  const tabClass = (active: boolean) =>
    cn(
      'rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors sm:text-sm',
      active ? 'bg-white text-[#0F766E] shadow-sm' : 'text-[#667085] hover:text-[#17213A]',
    )
  const pendingRequests = requestSummary.data?.pending ?? 0

  return (
    <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-5">
      <div className="flex flex-wrap items-start gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy">Worksheet</h1>
          <p className="mt-1 text-sm text-text-secondary">
            Track every employee&apos;s daily EOD update, date by date.
          </p>
        </div>
        <Badge variant="success">{isOrg ? 'Admin view' : 'Department view'}</Badge>
      </div>

      <nav
        className="inline-flex w-fit max-w-full flex-wrap rounded-xl bg-[#F2F4F7] p-1"
        aria-label="Worksheet sections"
      >
        {showMyWorksheetLink ? (
          <Link to={basePath} className={tabClass(pathname === basePath || pathname === `${basePath}/`)}>
            My Worksheet
          </Link>
        ) : null}
        <Link
          to={teamPath}
          className={tabClass(pathname.startsWith(teamPath))}
          aria-current={pathname.startsWith(teamPath) ? 'page' : undefined}
        >
          {isOrg ? 'All Worksheets' : 'Team Worksheets'}
        </Link>
        {isOrg ? (
          <Link
            to={`${basePath}/requests`}
            className={cn(tabClass(pathname.startsWith(`${basePath}/requests`)), 'inline-flex items-center gap-1.5')}
          >
            EOD requests
            {pendingRequests > 0 ? (
              <span className="rounded-full bg-[#F59E0B] px-1.5 text-[11px] font-bold text-white">
                {pendingRequests}
              </span>
            ) : null}
          </Link>
        ) : null}
        {canSettings ? (
          <Link to={`${basePath}/settings`} className={tabClass(pathname.startsWith(`${basePath}/settings`))}>
            Worksheet Settings
          </Link>
        ) : null}
      </nav>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="icon" aria-label="Previous month" onClick={() => shiftMonth(-1)}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="min-w-[130px] text-center text-sm font-bold text-navy">{monthLabel}</span>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Next month"
            disabled={isCurrentMonth}
            onClick={() => shiftMonth(1)}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        <div className="inline-flex rounded-xl bg-[#F2F4F7] p-1" role="tablist" aria-label="Date range">
          {(
            [
              { value: 'first', label: '1 – 15' },
              { value: 'second', label: `16 – ${range.lastDay}` },
              { value: 'full', label: 'Full month' },
            ] as const
          ).map((option) => (
            <button
              key={option.value}
              type="button"
              role="tab"
              aria-selected={effectiveSegment === option.value}
              disabled={option.value === 'second' && !secondHalfStarted}
              onClick={() => setSegment(option.value)}
              className={cn(tabClass(effectiveSegment === option.value), 'disabled:cursor-not-allowed disabled:opacity-40')}
            >
              {option.label}
            </button>
          ))}
        </div>

        {isOrg ? (
          <Select value={departmentId} onValueChange={setDepartmentId}>
            <SelectTrigger className="h-10 w-[180px]">
              <SelectValue placeholder="All departments" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All departments</SelectItem>
              {(departmentsQuery.data?.items ?? []).map((department) => (
                <SelectItem key={department.id} value={department.id}>
                  {department.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : null}

        <Select value={status} onValueChange={(value) => setStatus(value as StatusFilter)}>
          <SelectTrigger className="h-10 w-[150px]">
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All statuses</SelectItem>
            <SelectItem value="SUBMITTED">Submitted</SelectItem>
            <SelectItem value="DRAFT">Draft</SelectItem>
            <SelectItem value="MISSING">Missing</SelectItem>
          </SelectContent>
        </Select>

        <label className="relative min-w-[200px] flex-1 sm:max-w-[260px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            className="h-10 pl-9"
            value={searchInput}
            onChange={(event: React.ChangeEvent<HTMLInputElement>) => setSearchInput(event.target.value)}
            placeholder="Search employee"
            aria-label="Search employee"
          />
        </label>

        <Button
          type="button"
          variant="outline"
          className="ml-auto h-10 gap-2"
          disabled={exportState.isLoading}
          onClick={() => void handleExport()}
        >
          {exportState.isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
          Export
        </Button>
      </div>
      {exportError ? <p className="text-sm text-red-600">{exportError}</p> : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: 'Employees', value: summary?.employees ?? 0, hint: 'In scope', tone: 'text-navy' },
          { label: 'Submitted', value: summary?.submitted ?? 0, hint: focusLabel, tone: 'text-[#047857]' },
          { label: 'Draft', value: summary?.draft ?? 0, hint: 'Not yet submitted', tone: 'text-[#B45309]' },
          { label: 'Missing', value: summary?.missing ?? 0, hint: 'No update logged', tone: 'text-[#B91C1C]' },
        ].map((card) => (
          <div key={card.label} className="rounded-2xl border border-border-soft bg-white px-4 py-3 shadow-sm">
            <p className="text-xs text-text-secondary">{card.label}</p>
            <p className={cn('text-2xl font-bold', card.tone)}>{card.value}</p>
            <p className="text-[11px] text-text-secondary">{card.hint}</p>
          </div>
        ))}
      </div>

      {grid.isLoading ? (
        <div className="flex items-center gap-2 rounded-2xl border border-border-soft bg-white p-6 text-sm text-text-secondary">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading worksheets…
        </div>
      ) : grid.isError ? (
        <div className="space-y-2 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <p>{getWorksheetErrorMessage(grid.error, 'Could not load worksheets.')}</p>
          <Button type="button" variant="outline" size="sm" onClick={() => void grid.refetch()}>
            Retry
          </Button>
        </div>
      ) : employees.length === 0 || !grid.data?.dates.length ? (
        <div className="rounded-2xl border border-dashed border-border-soft bg-white p-8 text-center text-sm text-text-secondary">
          No employees match these filters.
        </div>
      ) : (
        <div className="relative">
          {grid.isFetching ? (
            <Loader2 className="absolute right-3 top-3 z-20 h-4 w-4 animate-spin text-text-secondary" />
          ) : null}
          <WorksheetMonthGrid
            dates={grid.data.dates}
            employees={employees}
            today={grid.data.today}
            onOpenCell={(index, date) => setSelected({ index, date })}
          />
        </div>
      )}

      {selected ? (
        <WorksheetEodDetailDialog
          open
          onOpenChange={(open) => {
            if (!open) setSelected(null)
          }}
          employees={employees}
          employeeIndex={selected.index}
          date={selected.date}
          onEmployeeIndexChange={(index) => setSelected({ index, date: selected.date })}
        />
      ) : null}
    </div>
  )
}

import { ArrowLeft, Loader2 } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { DatePicker } from '@/components/ui/date-picker'
import { cn } from '@/lib/utils'

import type { WorksheetDay, WorksheetEmployeeBrief } from '../api/worksheetsApi.types'
import { getWorksheetErrorMessage } from '../api/worksheetsApi'
import { WorksheetDayStatusBadge } from './WorksheetStatusBadge'
import { WorksheetSlotTimeline } from './WorksheetSlotTimeline'
import {
  formatDurationMinutes,
  formatLongDayLabel,
  parseDateInput,
} from '../utils/worksheetTime'

type DateMode = 'single' | 'multiple'

export type WorksheetTeamEodPanelProps = {
  basePath: string
  showMyWorksheetLink?: boolean
  compact?: boolean
  /** When true, date mode/picker are rendered by the parent page filter card. */
  hideDateControls?: boolean
  onBack?: () => void
  selectedEmployee: WorksheetEmployeeBrief | undefined
  dateMode: DateMode
  onSwitchMode: (mode: DateMode) => void
  selectedDate: string
  onSelectedDateChange: (value: string) => void
  selectedDates: string[]
  onSelectedDatesChange: (values: string[]) => void
  today: string
  activeDates: string[]
  visibleDays: { date: string; day: WorksheetDay | null }[]
  selectionSummary: {
    submitted: number
    draft: number
    missing: number
    totalMinutes: number
  }
  daysLoading: boolean
  daysFetching: boolean
  daysError: boolean
  daysErr: unknown
  onRetryDays: () => void
}

export function WorksheetTeamEodPanel({
  basePath,
  showMyWorksheetLink = true,
  compact = false,
  hideDateControls = false,
  onBack,
  selectedEmployee,
  dateMode,
  onSwitchMode,
  selectedDate,
  onSelectedDateChange,
  selectedDates,
  onSelectedDatesChange,
  today,
  activeDates,
  visibleDays,
  selectionSummary,
  daysLoading,
  daysFetching,
  daysError,
  daysErr,
  onRetryDays,
}: WorksheetTeamEodPanelProps) {
  const employeeName = selectedEmployee
    ? `${selectedEmployee.firstName} ${selectedEmployee.lastName}`.trim()
    : 'Employee'

  return (
    <div className={cn('space-y-4', compact && 'pt-2')}>
      <div className="space-y-3 rounded-2xl border border-border-soft bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            {onBack ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="-ml-2 mb-1 h-8 gap-1.5 px-2 text-[#0F766E] hover:bg-[#CCFBF1]/50 hover:text-[#115E59]"
                onClick={onBack}
              >
                <ArrowLeft className="h-4 w-4" />
                Back to employee list
              </Button>
            ) : null}
            <p className={cn('font-semibold text-navy', compact ? 'text-base' : 'text-lg')}>
              {employeeName}
            </p>
            <p className="text-sm text-text-secondary">
              {[
                selectedEmployee?.employeeCode,
                selectedEmployee?.departmentName,
                dateMode === 'single'
                  ? formatLongDayLabel(parseDateInput(selectedDate))
                  : activeDates.length === 0
                    ? 'No dates selected'
                    : `${activeDates.length} date${activeDates.length === 1 ? '' : 's'} selected`,
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>
          {!hideDateControls ? (
            <div className="inline-flex rounded-xl bg-[#F2F4F7] p-1">
              <button
                type="button"
                onClick={() => onSwitchMode('single')}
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
                onClick={() => onSwitchMode('multiple')}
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
          ) : null}
        </div>

        {!hideDateControls ? (
          <>
            <div className="max-w-sm">
              {dateMode === 'single' ? (
                <DatePicker
                  mode="single"
                  value={selectedDate}
                  onChange={onSelectedDateChange}
                  maxDate={today}
                  placeholder="Select date"
                />
              ) : (
                <DatePicker
                  mode="multiple"
                  values={selectedDates}
                  onValuesChange={onSelectedDatesChange}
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
                        onSelectedDatesChange(selectedDates.filter((item) => item !== date))
                      }
                      className="rounded-full border border-[#CCFBF1] bg-[#F0FDFA] px-3 py-1 text-xs font-semibold text-[#0F766E]"
                      title="Remove date"
                    >
                      {formatLongDayLabel(parseDateInput(date))} ×
                    </button>
                  ))}
              </div>
            ) : null}
          </>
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
            className="rounded-2xl border border-border-soft bg-white px-3 py-3 text-center shadow-sm"
          >
            <p className={cn('text-lg font-bold', stat.className)}>{stat.value}</p>
            <p className="text-[11px] text-text-secondary">{stat.label}</p>
          </div>
        ))}
      </div>

      {activeDates.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border-soft bg-white p-6 text-center text-sm text-text-secondary">
          Select at least one date to view EOD updates.
        </div>
      ) : daysLoading ? (
        <div className="flex items-center gap-2 text-sm text-text-secondary">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading worksheets…
        </div>
      ) : daysError ? (
        <div className="space-y-2 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <p>
            {getWorksheetErrorMessage(daysErr, 'Could not load worksheets for the selected dates.')}
          </p>
          <Button type="button" variant="outline" size="sm" onClick={onRetryDays}>
            Retry
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {daysFetching ? (
            <p className="inline-flex items-center gap-1 text-xs text-text-secondary">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Refreshing…
            </p>
          ) : null}
          {visibleDays.map(({ date, day }) => (
            <article
              key={date}
              className="space-y-3 rounded-2xl border border-border-soft bg-white p-4 shadow-sm sm:p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-navy">
                    {formatLongDayLabel(parseDateInput(date))}
                  </p>
                  <p className="text-xs text-text-secondary">
                    {day
                      ? `${formatDurationMinutes(day.filledMinutes)} logged`
                      : 'No worksheet logged'}
                    {day?.submittedAt
                      ? ` · Submitted ${new Date(day.submittedAt).toLocaleString()}`
                      : null}
                    {day?.updatedAt
                      ? ` · Updated ${new Date(day.updatedAt).toLocaleString()}`
                      : null}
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
                <p className="rounded-xl bg-[#F8FAFC] px-3 py-2 text-sm text-[#344054]">{day.summary}</p>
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

      {!compact && showMyWorksheetLink ? (
        <Button type="button" variant="outline" asChild>
          <Link to={`${basePath}`}>My worksheet</Link>
        </Button>
      ) : null}
    </div>
  )
}

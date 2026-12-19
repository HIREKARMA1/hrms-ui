import { ChevronLeft, ChevronRight, Loader2 } from 'lucide-react'
import { Fragment } from 'react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

import { getWorksheetErrorMessage, useGetEmployeeWorksheetDayQuery } from '../api/worksheetsApi'
import type { WorksheetGridEmployee, WorksheetSlot } from '../api/worksheetsApi.types'
import {
  formatDurationMinutes,
  formatLongDayLabel,
  formatMinutesLabel,
  parseDateInput,
} from '../utils/worksheetTime'
import { CELL_STATE_LABEL, employeeDisplayName } from '../utils/worksheetDisplay'
import { WorksheetEmployeeAvatar } from './WorksheetEmployeeAvatar'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  employees: WorksheetGridEmployee[]
  employeeIndex: number
  date: string
  onEmployeeIndexChange: (index: number) => void
}

type Row =
  | { kind: 'slot'; slot: WorksheetSlot }
  | { kind: 'gap'; start: number; end: number }

/** Slots in time order with the unlogged gaps between them shown as break rows. */
function withGaps(slots: WorksheetSlot[]): Row[] {
  const sorted = [...slots].sort((a, b) => a.startMinutes - b.startMinutes)
  const rows: Row[] = []
  sorted.forEach((slot, index) => {
    const previous = sorted[index - 1]
    if (previous && slot.startMinutes > previous.endMinutes) {
      rows.push({ kind: 'gap', start: previous.endMinutes, end: slot.startMinutes })
    }
    rows.push({ kind: 'slot', slot })
  })
  return rows
}

function Metric({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="rounded-xl bg-[#F4F6FA] px-3 py-2.5">
      <p className="text-[11px] text-text-secondary">{label}</p>
      <p className={cn('text-base font-bold', accent ? 'text-[#0F766E]' : 'text-navy')}>{value}</p>
    </div>
  )
}

export function WorksheetEodDetailDialog({
  open,
  onOpenChange,
  employees,
  employeeIndex,
  date,
  onEmployeeIndexChange,
}: Props) {
  const employee = employees[employeeIndex]
  const cell = employee?.cells[date]
  const hasEod = cell?.state === 'SUBMITTED' || cell?.state === 'DRAFT'
  const { data: day, isFetching, isError, error } = useGetEmployeeWorksheetDayQuery(
    { employeeId: employee?.id ?? '', date },
    { skip: !open || !employee || !hasEod },
  )

  if (!employee) return null
  const name = employeeDisplayName(employee)
  const slots = day?.slots ?? []
  const worked = slots.reduce((sum, slot) => sum + (slot.endMinutes - slot.startMinutes), 0)
  const first = slots.length ? Math.min(...slots.map((slot) => slot.startMinutes)) : null
  const last = slots.length ? Math.max(...slots.map((slot) => slot.endMinutes)) : null
  const rows = withGaps(slots)
  const breakMinutes = rows.reduce(
    (sum, row) => (row.kind === 'gap' ? sum + (row.end - row.start) : sum),
    0,
  )

  const statusBadge =
    cell?.state === 'SUBMITTED'
      ? `Submitted${cell.submittedAt ? ` · ${new Date(cell.submittedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}` : ''}`
      : CELL_STATE_LABEL[cell?.state ?? 'FUTURE'] || 'No update'

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader className="pr-8">
          <div className="flex flex-wrap items-start gap-3">
            <WorksheetEmployeeAvatar name={name} seed={employee.id} className="h-10 w-10 text-sm" />
            <div className="min-w-0 flex-1">
              <DialogTitle>{name}</DialogTitle>
              <DialogDescription>
                {[employee.departmentName, `EOD update for ${formatLongDayLabel(parseDateInput(date))}`]
                  .filter(Boolean)
                  .join(' · ')}
              </DialogDescription>
            </div>
            <span
              className={cn(
                'rounded-full px-2.5 py-1 text-xs font-semibold',
                cell?.state === 'SUBMITTED'
                  ? 'bg-[#D1FAE5] text-[#047857]'
                  : cell?.state === 'DRAFT'
                    ? 'bg-[#FEF3C7] text-[#B45309]'
                    : 'bg-[#FEE2E2] text-[#B91C1C]',
              )}
            >
              {statusBadge}
            </span>
          </div>
        </DialogHeader>

        {!hasEod ? (
          <p className="rounded-xl border border-dashed border-border-soft bg-[#F8FAFC] p-6 text-center text-sm text-text-secondary">
            No EOD update was logged for this date.
          </p>
        ) : isFetching && !day ? (
          <p className="flex items-center gap-2 text-sm text-text-secondary">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading EOD…
          </p>
        ) : isError ? (
          <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {getWorksheetErrorMessage(error, 'Could not load this EOD update.')}
          </p>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Metric label="Worked" value={formatDurationMinutes(worked)} accent />
              <Metric label="Break" value={formatDurationMinutes(breakMinutes)} />
              <Metric label="Rows" value={String(slots.length)} />
              <Metric
                label="First – last"
                value={
                  first !== null && last !== null
                    ? `${formatMinutesLabel(first)} – ${formatMinutesLabel(last)}`
                    : '—'
                }
              />
            </div>

            <div className="overflow-hidden rounded-xl border border-border-soft">
              <table className="w-full text-sm">
                <thead className="bg-[#F8FAFC] text-[11px] uppercase tracking-wide text-[#667085]">
                  <tr>
                    <th className="px-3 py-2 text-left font-semibold">Time</th>
                    <th className="px-3 py-2 text-left font-semibold">Duration</th>
                    <th className="px-3 py-2 text-left font-semibold">Task</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="px-3 py-4 text-center text-text-secondary">
                        No rows logged.
                      </td>
                    </tr>
                  ) : (
                    rows.map((row, index) => (
                      <Fragment key={row.kind === 'slot' ? row.slot.id : `gap-${index}`}>
                        {row.kind === 'gap' ? (
                          <tr className="border-t border-[#EEF0F4] bg-[#F4F6FA] text-text-secondary">
                            <td className="px-3 py-2">
                              {formatMinutesLabel(row.start)} – {formatMinutesLabel(row.end)}
                            </td>
                            <td className="px-3 py-2">{formatDurationMinutes(row.end - row.start)}</td>
                            <td className="px-3 py-2">Break</td>
                          </tr>
                        ) : (
                          <tr className="border-t border-[#EEF0F4]">
                            <td className="whitespace-nowrap px-3 py-2 font-semibold text-navy">
                              {formatMinutesLabel(row.slot.startMinutes)} –{' '}
                              {formatMinutesLabel(row.slot.endMinutes)}
                            </td>
                            <td className="px-3 py-2">
                              <span className="rounded-full bg-[#D1FAE5] px-2 py-0.5 text-xs font-semibold text-[#047857]">
                                {formatDurationMinutes(row.slot.endMinutes - row.slot.startMinutes)}
                              </span>
                            </td>
                            <td className="px-3 py-2 text-[#344054]">
                              <p>{row.slot.title}</p>
                              {row.slot.categoryName || row.slot.description ? (
                                <p className="text-xs text-text-secondary">
                                  {[row.slot.categoryName, row.slot.description]
                                    .filter(Boolean)
                                    .join(' · ')}
                                </p>
                              ) : null}
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {day?.summary ? (
              <div>
                <p className="mb-1.5 text-xs font-semibold text-navy">Notes from employee</p>
                <p className="whitespace-pre-wrap rounded-xl border border-border-soft bg-[#F8FAFC] px-3 py-2.5 text-sm text-[#344054]">
                  {day.summary}
                </p>
              </div>
            ) : null}
          </div>
        )}

        <DialogFooter className="border-t border-border-soft pt-4 sm:justify-between">
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={employeeIndex <= 0}
              onClick={() => onEmployeeIndexChange(employeeIndex - 1)}
            >
              <ChevronLeft className="mr-1 h-4 w-4" /> Previous employee
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={employeeIndex >= employees.length - 1}
              onClick={() => onEmployeeIndexChange(employeeIndex + 1)}
            >
              Next employee <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          </div>
          <Button
            type="button"
            className="bg-[#0F766E] text-white hover:bg-[#115E59]"
            onClick={() => onOpenChange(false)}
          >
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

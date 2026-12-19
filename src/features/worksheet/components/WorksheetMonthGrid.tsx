import { cn } from '@/lib/utils'

import type {
  WorksheetCellState,
  WorksheetGridDate,
  WorksheetGridEmployee,
} from '../api/worksheetsApi.types'
import { CELL_STATE_LABEL, employeeDisplayName } from '../utils/worksheetDisplay'
import { WorksheetCellIcon } from './WorksheetCellIcon'
import { WorksheetEmployeeAvatar } from './WorksheetEmployeeAvatar'

type Props = {
  dates: WorksheetGridDate[]
  employees: WorksheetGridEmployee[]
  today: string
  onOpenCell: (employeeIndex: number, date: string) => void
}

const OPENABLE: ReadonlySet<WorksheetCellState> = new Set(['SUBMITTED', 'DRAFT'])

export function WorksheetMonthGrid({ dates, employees, today, onOpenCell }: Props) {
  return (
    <div className="overflow-hidden rounded-2xl border border-border-soft bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full min-w-max border-collapse text-sm">
          <thead>
            <tr className="bg-[#F8FAFC]">
              <th className="sticky left-0 z-10 min-w-[200px] bg-[#F8FAFC] px-4 py-3 text-left text-xs font-semibold text-[#475467]">
                Employee
              </th>
              {dates.map((day) => {
                const isToday = day.date === today
                return (
                  <th
                    key={day.date}
                    title={day.offReason ?? undefined}
                    className={cn(
                      'w-11 min-w-11 px-1 py-2 text-center',
                      isToday
                        ? 'bg-[#0F766E] text-white'
                        : day.isOff
                          ? 'bg-[#FEF3E2] text-[#17213A]'
                          : 'text-[#17213A]',
                    )}
                  >
                    <div className="text-sm font-bold">{Number(day.date.slice(8, 10))}</div>
                    <div
                      className={cn(
                        'text-[10px] font-medium',
                        isToday ? 'text-white/85' : 'text-[#667085]',
                      )}
                    >
                      {day.weekday.slice(0, 3)}
                    </div>
                  </th>
                )
              })}
              <th className="min-w-[64px] px-3 py-3 text-center text-xs font-semibold text-[#475467]">
                Rate
              </th>
            </tr>
          </thead>
          <tbody>
            {employees.map((employee, employeeIndex) => {
              const name = employeeDisplayName(employee)
              return (
                <tr key={employee.id} className="border-t border-[#EEF0F4]">
                  <td className="sticky left-0 z-10 bg-white px-4 py-2.5">
                    <div className="flex items-center gap-2.5">
                      <WorksheetEmployeeAvatar name={name} seed={employee.id} />
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-semibold text-navy">{name}</p>
                        <p className="truncate text-[11px] text-text-secondary">
                          {employee.departmentName ?? employee.employeeCode}
                        </p>
                      </div>
                    </div>
                  </td>
                  {dates.map((day) => {
                    const cell = employee.cells[day.date]
                    const state = cell?.state ?? 'FUTURE'
                    const isToday = day.date === today
                    const label = `${name} · ${day.date} · ${CELL_STATE_LABEL[state]}`
                    return (
                      <td
                        key={day.date}
                        className={cn(
                          'px-1 py-2 text-center',
                          isToday ? 'bg-[#ECFDF5]' : day.isOff ? 'bg-[#FEF3E2]' : '',
                        )}
                      >
                        {OPENABLE.has(state) ? (
                          <button
                            type="button"
                            title={label}
                            aria-label={label}
                            onClick={() => onOpenCell(employeeIndex, day.date)}
                            className="rounded-full transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal/50"
                          >
                            <WorksheetCellIcon state={state} />
                          </button>
                        ) : (
                          <span title={label} className="inline-flex">
                            <WorksheetCellIcon state={state} />
                          </span>
                        )}
                      </td>
                    )
                  })}
                  <td className="px-3 py-2 text-center text-[13px] font-semibold text-[#344054]">
                    {employee.expected > 0 ? `${employee.submitted}/${employee.expected}` : '—'}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EEF0F4] px-4 py-3">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#344054]">
          {(['SUBMITTED', 'DRAFT', 'MISSING', 'PENDING', 'LEAVE', 'OFF'] as const).map((state) => (
            <span key={state} className="inline-flex items-center gap-1.5">
              <WorksheetCellIcon state={state} className={state === 'OFF' ? '' : 'h-5 w-5'} />
              {state === 'PENDING' ? 'Due today' : state === 'OFF' ? 'Weekly off' : CELL_STATE_LABEL[state]}
            </span>
          ))}
        </div>
        <p className="text-xs text-text-secondary">
          Click any tick or draft to open that employee&apos;s EOD update
        </p>
      </div>
    </div>
  )
}

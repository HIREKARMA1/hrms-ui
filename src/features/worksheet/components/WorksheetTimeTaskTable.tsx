import { Plus } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import type { WorksheetSlot } from '../api/worksheetsApi.types'
import { formatDurationMinutes, formatMinutesLabel } from '../utils/worksheetTime'
import { WorksheetItemStatusBadge } from './WorksheetStatusBadge'

type WorksheetTimeTaskTableProps = {
  slots: WorksheetSlot[]
  nextStartMinutes?: number | null
  readOnly?: boolean
  onAdd: (fromMinutes?: number) => void
  onEdit: (slot: WorksheetSlot) => void
}

export function WorksheetTimeTaskTable({
  slots,
  nextStartMinutes,
  readOnly = false,
  onAdd,
  onEdit,
}: WorksheetTimeTaskTableProps) {
  const workSlots = [...slots]
    .filter((slot) => slot.kind === 'WORK')
    .sort((a, b) => a.startMinutes - b.startMinutes)

  return (
    <section className="overflow-hidden rounded-2xl border border-[#E2E6EF] bg-white shadow-sm">
      <div className="flex items-center justify-between gap-3 border-b border-[#E2E6EF] px-4 py-3">
        <h2 className="text-sm font-semibold text-[#17213A]">Time and task</h2>
        {!readOnly ? (
          <Button
            type="button"
            size="sm"
            className="bg-[#0F766E] hover:bg-[#115E59]"
            onClick={() => onAdd()}
          >
            <Plus className="h-4 w-4" /> Add update
          </Button>
        ) : null}
      </div>

      {workSlots.length === 0 ? (
        <div className="space-y-3 p-6 text-center">
          <p className="text-sm text-[#667085]">No updates yet for this day.</p>
          {!readOnly ? (
            <Button type="button" variant="outline" onClick={() => onAdd()}>
              <Plus className="h-4 w-4" /> Add update
            </Button>
          ) : null}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-[#F8FAFC] text-[11px] font-semibold tracking-wide text-[#98A2B3] uppercase">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Time</th>
                <th className="px-4 py-2.5 font-semibold">Duration</th>
                <th className="px-4 py-2.5 font-semibold">Task</th>
                <th className="px-4 py-2.5 font-semibold">Project</th>
                <th className="px-4 py-2.5 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody>
              {workSlots.map((slot) => (
                <tr
                  key={slot.id}
                  className={cn(
                    'border-t border-[#E2E6EF]',
                    !readOnly && 'cursor-pointer hover:bg-[#F0FDFA]/10',
                  )}
                  onClick={readOnly ? undefined : () => onEdit(slot)}
                >
                  <td className="px-4 py-3 font-semibold whitespace-nowrap text-[#17213A]">
                    {formatMinutesLabel(slot.startMinutes)} –{' '}
                    {formatMinutesLabel(slot.endMinutes)}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-[#667085]">
                    {formatDurationMinutes(slot.endMinutes - slot.startMinutes)}
                  </td>
                  <td className="max-w-[220px] truncate px-4 py-3 text-[#17213A]">
                    {slot.title || '—'}
                  </td>
                  <td className="px-4 py-3">
                    {slot.categoryName ? (
                      <span className="rounded-full bg-[#F0FDFA] px-2.5 py-0.5 text-xs font-medium text-[#0F766E]">
                        {slot.categoryName}
                      </span>
                    ) : (
                      <span className="text-[#98A2B3]">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {slot.itemStatus !== 'EMPTY' ? (
                      <WorksheetItemStatusBadge status={slot.itemStatus} />
                    ) : (
                      '—'
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!readOnly ? (
        <div className="border-t border-[#E2E6EF] p-3">
          <button
            type="button"
            onClick={() => onAdd(nextStartMinutes ?? undefined)}
            className={cn(
              'flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#99F6E4] bg-[#F0FDFA] px-4 py-3 text-sm font-semibold text-[#0F766E]',
            )}
          >
            <Plus className="h-4 w-4" />
            {nextStartMinutes != null
              ? `Add next row from ${formatMinutesLabel(nextStartMinutes)}`
              : 'Add next row'}
          </button>
        </div>
      ) : null}
    </section>
  )
}

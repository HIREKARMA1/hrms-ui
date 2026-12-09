import { Pencil, Plus } from 'lucide-react'

import { cn } from '@/lib/utils'

import type { WorksheetSlot } from '../api/worksheetsApi.types'
import { formatDurationMinutes, formatMinutesLabel } from '../utils/worksheetTime'
import { WorksheetItemStatusBadge } from './WorksheetStatusBadge'

type WorksheetSlotTimelineProps = {
  slots: WorksheetSlot[]
  readOnly?: boolean
  onAdd?: () => void
  onEdit?: (slot: WorksheetSlot) => void
}

export function WorksheetSlotTimeline({
  slots,
  readOnly = false,
  onAdd,
  onEdit,
}: WorksheetSlotTimelineProps) {
  const workSlots = slots.filter((slot) => slot.kind === 'WORK')

  if (workSlots.length === 0) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-[#667085]">No updates yet for this day.</p>
        {!readOnly && onAdd ? (
          <button
            type="button"
            onClick={onAdd}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-[#99F6E4] bg-[#F0FDFA] px-4 py-4 text-sm font-semibold text-[#0F766E]"
          >
            <Plus className="h-4 w-4" />
            Add update
          </button>
        ) : null}
      </div>
    )
  }

  return (
    <ol className="space-y-3">
      {workSlots.map((slot) => {
        const duration = slot.endMinutes - slot.startMinutes
        return (
          <li key={slot.id}>
            <button
              type="button"
              disabled={readOnly}
              onClick={() => onEdit?.(slot)}
              className={cn(
                'w-full rounded-2xl border border-[#E2E6EF] bg-white p-3 text-left shadow-sm',
                !readOnly && 'hover:border-[#99F6E4]',
              )}
            >
              <div className="mb-1 flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold text-[#17213A]">
                  {formatMinutesLabel(slot.startMinutes)} –{' '}
                  {formatMinutesLabel(slot.endMinutes)}
                </span>
                <span className="rounded-full bg-[#CCFBF1] px-2 py-0.5 text-[11px] font-semibold text-[#0F766E]">
                  {formatDurationMinutes(duration)}
                </span>
                {slot.categoryName ? (
                  <span className="rounded-full bg-[#F0FDFA] px-2 py-0.5 text-[11px] font-medium text-[#0F766E]">
                    {slot.categoryName}
                  </span>
                ) : null}
                {slot.itemStatus !== 'EMPTY' ? (
                  <WorksheetItemStatusBadge status={slot.itemStatus} />
                ) : null}
                {!readOnly ? (
                  <Pencil className="ml-auto h-3.5 w-3.5 text-[#98A2B3]" />
                ) : null}
              </div>
              <p className="text-sm font-semibold text-[#17213A]">
                {slot.title || 'Untitled update'}
              </p>
              {slot.description ? (
                <p className="mt-1 text-sm text-[#667085]">{slot.description}</p>
              ) : null}
            </button>
          </li>
        )
      })}
      {!readOnly && onAdd ? (
        <li>
          <button
            type="button"
            onClick={onAdd}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-[#99F6E4] bg-[#F0FDFA] px-4 py-3 text-sm font-semibold text-[#0F766E]"
          >
            <Plus className="h-4 w-4" />
            Add update
          </button>
        </li>
      ) : null}
    </ol>
  )
}

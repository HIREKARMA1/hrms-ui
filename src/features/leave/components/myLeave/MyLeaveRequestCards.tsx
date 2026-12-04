/**
 * Mobile leave request cards matching Leave Management design.
 */

import { Button } from '@/components/ui/button'

import type { LeaveRequest } from '../../types/leaveRequest'
import { formatDate } from '../../utils/formatDate'
import { LeaveStatusPill } from '../LeaveStatusPill'
import { LeaveTypeChip } from '../LeaveTypeChip'
import { LeaveEmptyState } from '../shared/LeaveEmptyState'
import { RowLinkButton } from '../shared/LeaveRowActions'

type MyLeaveRequestCardsProps = {
  rows: LeaveRequest[]
  onView: (row: LeaveRequest) => void
  onCancel: (row: LeaveRequest) => void
  canCancel: (row: LeaveRequest) => boolean
  onApply?: () => void
}

export function MyLeaveRequestCards({
  rows,
  onView,
  onCancel,
  canCancel,
  onApply,
}: MyLeaveRequestCardsProps) {
  if (rows.length === 0) {
    return (
      <div className="rounded-[1.25rem] border border-[#E8EBF2] bg-white">
        <LeaveEmptyState
          message="No leave requests to show."
          action={
            onApply ? (
              <Button type="button" size="sm" onClick={onApply}>
                Apply for leave
              </Button>
            ) : null
          }
        />
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {rows.map((row) => (
        <article
          key={row.id}
          className="rounded-[1.25rem] border border-[#E8EBF2] bg-white p-4 shadow-[0_2px_8px_rgba(23,33,58,0.04)]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <LeaveTypeChip code={row.leaveTypeCode} abbreviated />
            <div className="flex flex-wrap gap-1">
              <LeaveStatusPill status={row.currentStepLabel} />
              {row.escalated ? <LeaveStatusPill status="Escalated" /> : null}
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-[12px]">
            <div>
              <p className="text-[#667085]">From</p>
              <p className="font-semibold text-[#17213A]">{formatDate(row.fromDate)}</p>
            </div>
            <div>
              <p className="text-[#667085]">To</p>
              <p className="font-semibold text-[#17213A]">{formatDate(row.toDate)}</p>
            </div>
            <div>
              <p className="text-[#667085]">Days</p>
              <p className="font-semibold text-[#17213A]">{row.days}</p>
            </div>
            <div>
              <p className="text-[#667085]">Applied on</p>
              <p className="font-semibold text-[#17213A]">{formatDate(row.appliedOn)}</p>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#EEF0F6] pt-3">
            <RowLinkButton onClick={() => onView(row)}>View</RowLinkButton>
            {canCancel(row) ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-8 rounded-lg"
                onClick={() => onCancel(row)}
              >
                Cancel
              </Button>
            ) : null}
          </div>
        </article>
      ))}
    </div>
  )
}

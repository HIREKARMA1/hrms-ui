/**
 * Mobile encashment request cards matching Leave Management design.
 */

import { Button } from '@/components/ui/button'

import type { HrEncashmentRequestRow } from '../../types/api/leaveEncashmentList.types'
import { formatDate } from '../../utils/formatDate'
import { LeaveStatusPill } from '../LeaveStatusPill'
import { LeaveTypeChip } from '../LeaveTypeChip'
import { LeaveEmptyState } from '../shared/LeaveEmptyState'
import { RowLinkButton } from '../shared/LeaveRowActions'

type Props = {
  rows: HrEncashmentRequestRow[]
  onView: (row: HrEncashmentRequestRow) => void
  onRequest?: () => void
  emptyMessage?: string
}

export function MyEncashmentRequestCards({
  rows,
  onView,
  onRequest,
  emptyMessage = 'No encashment requests to show.',
}: Props) {
  if (rows.length === 0) {
    return (
      <div className="rounded-[1.25rem] border border-[#E8EBF2] bg-white">
        <LeaveEmptyState
          message={emptyMessage}
          action={
            onRequest ? (
              <Button type="button" size="sm" variant="outline" onClick={onRequest}>
                Request encashment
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
            <LeaveStatusPill status={row.status} />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3 text-[12px]">
            <div>
              <p className="text-[#667085]">Days</p>
              <p className="font-semibold text-[#17213A]">{row.days}</p>
            </div>
            <div>
              <p className="text-[#667085]">Requested</p>
              <p className="font-semibold text-[#17213A]">{formatDate(row.appliedOn)}</p>
            </div>
          </div>
          <div className="mt-3 border-t border-[#EEF0F6] pt-3">
            <RowLinkButton onClick={() => onView(row)}>View</RowLinkButton>
          </div>
        </article>
      ))}
    </div>
  )
}

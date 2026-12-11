/**
 * Leave fields in the same row layout as the notification email summary table.
 */

import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

type ApplyLeaveComposeDetailsTableProps = {
  leaveTypeCell: ReactNode
  datesCell: ReactNode
  durationCell: ReactNode
  daysLabel: string
  className?: string
}

function DetailRow({
  label,
  children,
  last,
}: {
  label: string
  children: ReactNode
  last?: boolean
}) {
  return (
    <tr className={cn(!last && 'border-b border-hrms-border/60')}>
      <th
        scope="row"
        className="w-[36%] min-w-[5.25rem] max-w-[9rem] bg-hrms-muted-bg/40 px-2 py-2 text-left text-[11px] font-semibold text-hrms-text-secondary align-top sm:px-3 sm:py-2.5 sm:text-xs sm:align-middle"
      >
        {label}
      </th>
      <td className="min-w-0 px-2 py-2 text-sm text-hrms-navy align-top break-words sm:px-3 sm:align-middle">
        {children}
      </td>
    </tr>
  )
}

export function ApplyLeaveComposeDetailsTable({
  leaveTypeCell,
  datesCell,
  durationCell,
  daysLabel,
  className,
}: ApplyLeaveComposeDetailsTableProps) {
  return (
    <div
      className={cn(
        'min-w-0 overflow-x-auto rounded-lg border border-hrms-border/70 bg-white shadow-sm ring-1 ring-black/[0.02]',
        className,
      )}
    >
      <table className="w-full min-w-[16rem] border-collapse text-sm">
        <tbody>
          <DetailRow label="Leave type">{leaveTypeCell}</DetailRow>
          <DetailRow label="Dates">{datesCell}</DetailRow>
          <DetailRow label="Duration">{durationCell}</DetailRow>
          <DetailRow label="Days" last>
            <span className="font-medium tabular-nums text-hrms-navy">{daysLabel}</span>
          </DetailRow>
        </tbody>
      </table>
    </div>
  )
}
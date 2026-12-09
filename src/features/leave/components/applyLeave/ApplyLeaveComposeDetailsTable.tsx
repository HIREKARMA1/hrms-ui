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
        className="w-[38%] min-w-[7rem] bg-hrms-muted-bg/40 px-3 py-2.5 text-left text-xs font-semibold text-hrms-text-secondary align-top sm:align-middle"
      >
        {label}
      </th>
      <td className="px-3 py-2 text-sm text-hrms-navy align-top sm:align-middle">{children}</td>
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
        'overflow-hidden rounded-lg border border-hrms-border/70 bg-white shadow-sm ring-1 ring-black/[0.02]',
        className,
      )}
    >
      <table className="w-full border-collapse text-sm">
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
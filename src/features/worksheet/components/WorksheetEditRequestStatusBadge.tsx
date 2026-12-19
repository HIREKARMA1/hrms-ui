import { cn } from '@/lib/utils'

import type { WorksheetEditRequestStatus } from '../api/worksheetsApi.types'

const STYLE: Record<WorksheetEditRequestStatus, { label: string; className: string }> = {
  PENDING: { label: 'Pending', className: 'bg-[#FEF3C7] text-[#B45309]' },
  APPROVED: { label: 'Approved', className: 'bg-[#D1FAE5] text-[#047857]' },
  USED: { label: 'Approved', className: 'bg-[#D1FAE5] text-[#047857]' },
  EXPIRED: { label: 'Expired', className: 'bg-[#F2F4F7] text-[#475467]' },
  REJECTED: { label: 'Rejected', className: 'bg-[#FEE2E2] text-[#B91C1C]' },
  CANCELLED: { label: 'Cancelled', className: 'bg-[#F2F4F7] text-[#475467]' },
}

export function WorksheetEditRequestStatusBadge({
  status,
  className,
}: {
  status: WorksheetEditRequestStatus
  className?: string
}) {
  const style = STYLE[status]
  return (
    <span
      className={cn(
        'inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold',
        style.className,
        className,
      )}
    >
      {style.label}
    </span>
  )
}
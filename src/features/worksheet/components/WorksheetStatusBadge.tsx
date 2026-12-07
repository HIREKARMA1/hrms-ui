import { cn } from '@/lib/utils'

import type { WorksheetDayStatus, WorksheetItemStatus } from '../api/worksheetsApi.types'

const DAY_STYLES: Record<WorksheetDayStatus | 'MISSING', string> = {
  DRAFT: 'bg-[#FFEDD5] text-[#C2410C]',
  SUBMITTED: 'bg-[#DCFCE7] text-[#15803D]',
  MISSING: 'bg-[#FEE2E2] text-[#B91C1C]',
}

const ITEM_STYLES: Record<Exclude<WorksheetItemStatus, 'EMPTY'>, string> = {
  DONE: 'bg-[#DCFCE7] text-[#15803D]',
  IN_PROGRESS: 'bg-[#FFEDD5] text-[#C2410C]',
  BLOCKED: 'bg-[#FEE2E2] text-[#B91C1C]',
}

export function WorksheetDayStatusBadge({
  status,
}: {
  status: WorksheetDayStatus | 'MISSING'
}) {
  const label =
    status === 'DRAFT' ? 'Draft' : status === 'SUBMITTED' ? 'Submitted' : 'Missing'
  return (
    <span
      className={cn(
        'inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold',
        DAY_STYLES[status],
      )}
    >
      {label}
    </span>
  )
}

export function WorksheetItemStatusBadge({
  status,
}: {
  status: Exclude<WorksheetItemStatus, 'EMPTY'>
}) {
  const label =
    status === 'DONE' ? 'Done' : status === 'IN_PROGRESS' ? 'In progress' : 'Blocked'
  return (
    <span
      className={cn(
        'inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold',
        ITEM_STYLES[status],
      )}
    >
      {label}
    </span>
  )
}

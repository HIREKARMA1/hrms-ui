import { Check, Clock3, Pencil, X } from 'lucide-react'

import { cn } from '@/lib/utils'

import type { WorksheetCellState } from '../api/worksheetsApi.types'

/** Round status marker used in the worksheet grid and its legend. */
export function WorksheetCellIcon({
  state,
  className,
}: {
  state: WorksheetCellState
  className?: string
}) {
  const base = 'inline-flex h-6 w-6 items-center justify-center rounded-full'
  switch (state) {
    case 'SUBMITTED':
      return (
        <span className={cn(base, 'bg-[#0F9D7A] text-white', className)}>
          <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden />
        </span>
      )
    case 'DRAFT':
      return (
        <span className={cn(base, 'bg-[#F59E0B] text-white', className)}>
          <Pencil className="h-3 w-3" strokeWidth={2.5} aria-hidden />
        </span>
      )
    case 'MISSING':
      return (
        <span className={cn(base, 'bg-[#E5484D] text-white', className)}>
          <X className="h-3.5 w-3.5" strokeWidth={3} aria-hidden />
        </span>
      )
    case 'PENDING':
      return (
        <span className={cn(base, 'border border-dashed border-[#98A2B3] text-[#98A2B3]', className)}>
          <Clock3 className="h-3.5 w-3.5" aria-hidden />
        </span>
      )
    case 'LEAVE':
      return (
        <span
          className={cn(
            base,
            'bg-[#E0E7FF] text-[10px] font-bold text-[#4338CA]',
            className,
          )}
        >
          L
        </span>
      )
    case 'OFF':
      return <span className={cn('text-sm text-[#98A2B3]', className)}>–</span>
    default:
      return <span className={cn('text-sm text-[#D0D5DD]', className)}>·</span>
  }
}

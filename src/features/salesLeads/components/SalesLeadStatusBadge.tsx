import { CalendarClock } from 'lucide-react'

import { cn } from '@/lib/utils'

import type { SalesLeadStatus } from '../api/salesLeadsApi.types'
import { SALES_LEAD_STATUS_META } from '../constants/salesLeadStatus'
import { followUpState, formatDateTime } from '../utils/salesLeadFormat'

export function SalesLeadStatusBadge({
  status,
  className,
}: {
  status: SalesLeadStatus
  className?: string
}) {
  const meta = SALES_LEAD_STATUS_META[status]
  return (
    <span
      className={cn(
        'inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold',
        className,
      )}
      style={{ backgroundColor: meta.bg, color: meta.fg }}
    >
      {meta.label}
    </span>
  )
}

export function SalesLeadFollowUp({ value }: { value: string | null }) {
  const state = followUpState(value)
  if (!state) return <span className="text-xs text-slate-400">—</span>
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium',
        state === 'overdue' && 'text-rose-600',
        state === 'today' && 'text-amber-700',
        state === 'upcoming' && 'text-slate-600',
      )}
      title={formatDateTime(value)}
    >
      <CalendarClock className="size-3.5" aria-hidden />
      {state === 'overdue' ? 'Overdue · ' : state === 'today' ? 'Today · ' : ''}
      {formatDateTime(value)}
    </span>
  )
}

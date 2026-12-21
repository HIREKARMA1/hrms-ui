import { X } from 'lucide-react'
import type { ReactNode } from 'react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import { LEADS_QUICK_SELECT_COUNTS } from '../../utils/leadsTabListQuery'

type LeadsSelectionBarProps = {
  count: number
  onClear: () => void
  /** Shows "Select 10 / 30 / 50" (first rows in table order). */
  onQuickSelect?: (count: number) => void
  message?: string | null
  children?: ReactNode
}

/** "N selected" strip above a lead table with the bulk actions for the selection. */
export function LeadsSelectionBar({
  count,
  onClear,
  onQuickSelect,
  message,
  children,
}: LeadsSelectionBarProps) {
  if (count === 0 && !onQuickSelect && !message) return null

  return (
    <div
      className={cn(
        'flex flex-col gap-2 rounded-xl border px-3 py-2 sm:flex-row sm:flex-wrap sm:items-center',
        count > 0 ? 'border-hrms-lavender-border bg-hrms-lavender/40' : 'border-hrms-border bg-white',
      )}
    >
      {onQuickSelect ? (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-medium text-hrms-text-secondary">Quick select</span>
          {LEADS_QUICK_SELECT_COUNTS.map((value) => (
            <Button
              key={value}
              type="button"
              variant="outline"
              size="sm"
              className="h-8 rounded-lg px-3"
              onClick={() => onQuickSelect(value)}
            >
              {value}
            </Button>
          ))}
        </div>
      ) : null}
      {count > 0 ? (
        <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
          <span className="text-sm font-medium text-hrms-navy">{count} selected</span>
          {children}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 gap-1 px-2 text-hrms-text-secondary"
            onClick={onClear}
          >
            <X className="size-3.5" aria-hidden />
            Clear
          </Button>
        </div>
      ) : null}
      {message ? (
        <span className={cn('text-sm text-emerald-700', count === 0 && 'sm:ml-auto')}>
          {message}
        </span>
      ) : null}
    </div>
  )
}

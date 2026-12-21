import { CalendarRange, X } from 'lucide-react'

import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

import { useLeads } from '../hooks/useLeads'
import { CLEARED_DATE_RANGE } from '../utils/leadsTabListQuery'

const DATE_INPUT =
  'h-9 w-[9.5rem] rounded-lg border border-hrms-border bg-white px-2.5 text-sm text-hrms-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hrms-focus'

/** From / To filter on lead created date, shared by every lead list tab. */
export function LeadsDateRangeFilter({ className }: { className?: string }) {
  const { listQuery, setListQuery } = useLeads()
  const from = listQuery.createdFrom ?? ''
  const to = listQuery.createdTo ?? ''
  const active = Boolean(from || to)

  return (
    <div className={cn('flex flex-wrap items-center gap-2', className)}>
      <CalendarRange className="hidden h-4 w-4 text-hrms-text-muted sm:block" aria-hidden />
      <label className="flex items-center gap-1.5 text-xs font-medium text-hrms-text-secondary">
        From
        <Input
          type="date"
          value={from}
          max={to || undefined}
          onChange={(event) => setListQuery({ createdFrom: event.target.value || undefined })}
          className={DATE_INPUT}
          aria-label="Created from date"
        />
      </label>
      <label className="flex items-center gap-1.5 text-xs font-medium text-hrms-text-secondary">
        To
        <Input
          type="date"
          value={to}
          min={from || undefined}
          onChange={(event) => setListQuery({ createdTo: event.target.value || undefined })}
          className={DATE_INPUT}
          aria-label="Created to date"
        />
      </label>
      {active ? (
        <button
          type="button"
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-hrms-primary hover:bg-hrms-muted-bg"
          onClick={() => setListQuery(CLEARED_DATE_RANGE)}
        >
          <X className="h-3.5 w-3.5" aria-hidden />
          Clear dates
        </button>
      ) : null}
    </div>
  )
}

import { CalendarClock, Phone } from 'lucide-react'

import { cn } from '@/lib/utils'

import type { MyLeadCallback } from '../../../api/leadsApi.types'
import { formatCallbackDate } from '../../../utils/leadCallback'
import { LeadsOverviewCard } from '../LeadsOverviewCard'
import { OVERVIEW_FOCUS, OVERVIEW_MOTION } from '../leadsOverviewUi'

type CallbacksDueCardProps = {
  items: MyLeadCallback[]
  total: number
  upcoming: number
  loading: boolean
  onOpenLead: (leadId: string) => void
}

/** Future Hiring leads whose call back date is today or overdue. */
export function CallbacksDueCard({ items, total, upcoming, loading, onOpenLead }: CallbacksDueCardProps) {
  const subtitle =
    total > 0
      ? `${total} due${upcoming > 0 ? ` · ${upcoming} in the next 7 days` : ''}`
      : 'Future Hiring leads to call back'

  return (
    <LeadsOverviewCard
      variant="overview"
      icon={CalendarClock}
      iconVariant="overview-amber"
      title="Callbacks due"
      subtitle={subtitle}
      bodyClassName="p-0"
    >
      {loading ? (
        <p className="px-5 py-6 text-center text-sm text-[#667085]">Loading…</p>
      ) : items.length === 0 ? (
        <p className="px-5 py-6 text-center text-sm text-[#667085]">
          No callbacks due · {upcoming} in the next 7 days
        </p>
      ) : (
        <ul className="grid max-h-[300px] gap-px overflow-y-auto bg-[#E2E6EF] sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <li key={item.leadId} className="bg-white">
              <button
                type="button"
                onClick={() => onOpenLead(item.leadId)}
                className={cn(
                  'flex w-full items-center gap-3 px-5 py-3 text-left hover:bg-[#F7F8FC]',
                  OVERVIEW_MOTION,
                  OVERVIEW_FOCUS,
                )}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-semibold text-[#17213A]">
                    {item.leadName}
                  </span>
                  <span className="mt-0.5 flex items-center gap-1 text-xs text-[#667085]">
                    <Phone className="h-3 w-3" aria-hidden />
                    {item.phone}
                  </span>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-1">
                  <span className="text-xs tabular-nums text-[#475467]">
                    {formatCallbackDate(item.callbackDate)}
                  </span>
                  <span
                    className={cn(
                      'rounded-full px-2 py-0.5 text-[10px] font-semibold',
                      item.overdue ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700',
                    )}
                  >
                    {item.overdue ? 'Overdue' : 'Today'}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </LeadsOverviewCard>
  )
}

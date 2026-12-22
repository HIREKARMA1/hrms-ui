import { CalendarClock, FileText } from 'lucide-react'

import { cn } from '@/lib/utils'

import type { Lead } from '../../types/lead'
import { formatCallbackDate, isCallbackDue } from '../../utils/leadCallback'
import { LeadCallStatusPill } from '../LeadCallStatusPill'

/** Call-status pill plus small chips for received JDs and the Future Hiring callback date. */
export function LeadStatusWithJd({ lead }: { lead: Lead }) {
  const count = lead.jdCount ?? 0
  const due = isCallbackDue(lead.callbackDate)
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <LeadCallStatusPill name={lead.callStatusName} />
      {count > 0 ? (
        <span
          className="inline-flex items-center gap-1 rounded-md bg-sky-50 px-1.5 py-0.5 text-[11px] font-medium text-sky-700"
          title={`${count} JD${count === 1 ? '' : 's'} received`}
        >
          <FileText className="h-3 w-3" />
          JD × {count}
        </span>
      ) : null}
      {lead.callbackDate ? (
        <span
          className={cn(
            'inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium',
            due ? 'bg-amber-50 text-amber-700' : 'bg-indigo-50 text-indigo-700',
          )}
          title={due ? 'Call back due' : 'Call back on'}
        >
          <CalendarClock className="h-3 w-3" />
          {formatCallbackDate(lead.callbackDate)}
        </span>
      ) : null}
    </div>
  )
}

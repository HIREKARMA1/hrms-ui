import { FileText } from 'lucide-react'

import type { Lead } from '../../types/lead'
import { LeadCallStatusPill } from '../LeadCallStatusPill'

/** Call-status pill plus a small JD count chip when JDs were received. */
export function LeadStatusWithJd({ lead }: { lead: Lead }) {
  const count = lead.jdCount ?? 0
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
    </div>
  )
}

import { Badge } from '@/components/ui/badge'

import type { BackendApplication } from '../../api/applicationsApi.types'
import { formatApplicationStatus } from '../../utils/applicationFormat'
import { formatPostedDate } from '../../utils/jobFormat'

type MyApplicationCardProps = {
  application: BackendApplication
}

export function MyApplicationCard({ application }: MyApplicationCardProps) {
  return (
    <article className="overflow-hidden rounded-[1.25rem] border border-[#E8EBF2] bg-white shadow-[0_2px_8px_rgba(23,33,58,0.04)]">
      <div className="flex items-start justify-between gap-3 p-4">
        <div className="min-w-0 space-y-1">
          <h3 className="text-[16px] font-bold tracking-tight text-[#17213A]">
            {application.jobPosting?.title ?? application.jobPostingId}
          </h3>
          <p className="break-all text-[12px] text-[#98A2B3]">{application.id}</p>
        </div>
        <Badge
          variant="secondary"
          className="shrink-0 rounded-full bg-[#F0FDFA] px-2.5 py-1 text-[12px] font-semibold text-[#0F766E]"
        >
          {formatApplicationStatus(application.status)}
        </Badge>
      </div>

      <div className="grid grid-cols-2 gap-3 border-t border-[#EEF0F6] bg-[#FAFBFD] px-4 py-3">
        <div>
          <p className="text-[11px] font-medium tracking-wide text-[#98A2B3] uppercase">
            Source
          </p>
          <p className="mt-0.5 text-[13px] font-semibold text-[#17213A]">
            {application.source}
          </p>
        </div>
        <div>
          <p className="text-[11px] font-medium tracking-wide text-[#98A2B3] uppercase">
            Applied
          </p>
          <p className="mt-0.5 text-[13px] font-semibold text-[#17213A]">
            {formatPostedDate(application.appliedAt ?? application.createdAt)}
          </p>
        </div>
      </div>
    </article>
  )
}

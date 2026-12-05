import { Briefcase, CalendarDays, MapPin, UserPlus } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

import type { BackendJob } from '../../api/jobsApi.types'
import {
  formatEmploymentType,
  formatExperience,
  formatPostedDate,
  formatWorkMode,
} from '../../utils/jobFormat'
import { ApiJobStatusBadge } from '../jobs/ApiJobStatusBadge'

type OpenJobCardProps = {
  job: BackendJob
  onViewDetails: () => void
  /** Employee refer CTA */
  referTo?: string
  /** Manager apply CTA */
  applySlot?: ReactNode
  /** HR/admin action row (edit, applicants, etc.) */
  adminActions?: ReactNode
}

export function OpenJobCard({
  job,
  onViewDetails,
  referTo,
  applySlot,
  adminActions,
}: OpenJobCardProps) {
  return (
    <article className="flex flex-col rounded-[1.25rem] border border-[#E8EBF2] bg-white shadow-[0_2px_8px_rgba(23,33,58,0.04)]">
      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-[16px] font-bold tracking-tight text-[#17213A]">
                {job.title}
              </h3>
              <ApiJobStatusBadge status={job.status} />
            </div>
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[#667085]">
              <span className="inline-flex items-center gap-1">
                <Briefcase className="h-3.5 w-3.5 shrink-0 text-[#0F766E]" />
                {job.department?.name ?? 'Department TBA'}
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0F766E]" />
                {job.location || '—'}
              </span>
            </p>
          </div>
          <div className="shrink-0 rounded-xl bg-[#F0FDFA] px-2.5 py-2 text-center">
            <p className="text-[15px] font-bold leading-none text-[#0F766E]">
              {job.openings}
            </p>
            <p className="mt-1 text-[10px] font-semibold tracking-wide text-[#0F766E] uppercase">
              {job.openings === 1 ? 'opening' : 'openings'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <Badge variant="secondary" className="rounded-full">
            {formatEmploymentType(job.employmentType)}
          </Badge>
          <Badge variant="outline" className="rounded-full">
            {formatWorkMode(job.workMode)}
          </Badge>
          <Badge variant="outline" className="rounded-full">
            {formatExperience(job.minExperienceYears, job.maxExperienceYears)}
          </Badge>
        </div>

        {job.skills.length ? (
          <p className="line-clamp-1 text-[12px] text-[#667085]">
            Skills: {job.skills.join(', ')}
          </p>
        ) : null}

        {job.description ? (
          <p className="line-clamp-2 text-[13px] leading-snug text-[#475467]">
            {job.description}
          </p>
        ) : null}

        <p className="inline-flex flex-wrap items-center gap-1 text-[12px] text-[#667085]">
          <CalendarDays className="h-3.5 w-3.5 shrink-0" />
          Deadline: {job.applicationDeadline ?? 'Open'} · Posted{' '}
          {formatPostedDate(job.createdAt)}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-[#EEF0F6] bg-[#FAFBFD] px-4 py-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-9 rounded-xl border-[#E2E6EF]"
          onClick={onViewDetails}
        >
          View details
        </Button>
        {referTo ? (
          <Button
            type="button"
            size="sm"
            className="h-9 rounded-xl bg-[#0F766E] hover:bg-[#115E59]"
            asChild
          >
            <Link to={referTo}>
              <UserPlus className="h-4 w-4" />
              Refer a candidate
            </Link>
          </Button>
        ) : null}
        {applySlot}
        {adminActions}
      </div>
    </article>
  )
}

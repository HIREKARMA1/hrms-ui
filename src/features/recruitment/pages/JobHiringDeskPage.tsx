import { ArrowLeft, CalendarDays, Loader2, Search, Users } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, Navigate, useLocation, useParams } from 'react-router-dom'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { getApiErrorMessage } from '@/services/api/errors'

import { useListApplicationsQuery } from '../api/applicationsApi'
import type { ApplicationStatus, BackendApplication } from '../api/applicationsApi.types'
import { useGetJobQuery } from '../api/jobsApi'
import { RecruitmentPageShell, StageBadge } from '../components'
import { ApiJobStatusBadge } from '../components/jobs/ApiJobStatusBadge'
import { RECRUITMENT_FILTER_BAR, RECRUITMENT_TABLE_SHELL } from '../components/shared/recruitmentUi'
import type { PipelineStage } from '../types/recruitment'
import { formatEmploymentType } from '../utils/jobFormat'
import { recruitmentRoutePrefix } from '../utils/recruitmentRoutes'
import { PIPELINE_STAGES } from '../utils/pipeline'

const STATUS_TO_STAGE: Record<ApplicationStatus, PipelineStage> = {
  APPLIED: 'Applied',
  SCREENING: 'Screening',
  SHORTLISTED: 'Shortlisted',
  INTERVIEW: 'Interview',
  SELECTED: 'Selected',
  OFFER_RELEASED: 'Offer Released',
  JOINED: 'Joined',
  REJECTED: 'Rejected',
  WITHDRAWN: 'Rejected',
}

function applicationStage(status: ApplicationStatus): PipelineStage {
  return STATUS_TO_STAGE[status] ?? 'Applied'
}

function applicantName(application: BackendApplication): string {
  return application.candidate?.fullName?.trim() || application.candidate?.email || 'Candidate'
}

function applicantEmail(application: BackendApplication): string {
  return application.candidate?.email?.trim() || '—'
}

export function JobHiringDeskPage() {
  const { jobId = '' } = useParams<{ jobId: string }>()
  const location = useLocation()
  const prefix = recruitmentRoutePrefix(location.pathname)

  const [search, setSearch] = useState('')
  const [stageFilter, setStageFilter] = useState<string>('All')

  const jobQuery = useGetJobQuery(jobId, { skip: !jobId })
  const applicationsQuery = useListApplicationsQuery(
    { jobPostingId: jobId, limit: 100, page: 1, sortBy: 'appliedAt', sortOrder: 'desc' },
    { skip: !jobId },
  )

  const job = jobQuery.data
  const applications = applicationsQuery.data?.items ?? []

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return applications.filter((application) => {
      const stage = applicationStage(application.status)
      if (stageFilter !== 'All' && stage !== stageFilter) return false
      if (!q) return true
      const name = applicantName(application).toLowerCase()
      const email = applicantEmail(application).toLowerCase()
      return name.includes(q) || email.includes(q)
    })
  }, [applications, search, stageFilter])

  const inInterviewCount = applications.filter((application) =>
    ['INTERVIEW', 'SELECTED', 'OFFER_RELEASED'].includes(application.status),
  ).length

  if (!jobId) return <Navigate to={`/${prefix}/recruitment/jobs`} replace />

  if (jobQuery.isLoading || applicationsQuery.isLoading) {
    return (
      <RecruitmentPageShell activeSection="Hiring desk">
        <p className="inline-flex items-center gap-2 text-sm text-[#667085]">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading hiring desk…
        </p>
      </RecruitmentPageShell>
    )
  }

  if (jobQuery.isError || !job) {
    return (
      <RecruitmentPageShell activeSection="Hiring desk">
        <p role="alert" className="text-sm text-red-600">
          {getApiErrorMessage(jobQuery.error, 'Job not found.')}
        </p>
        <Button type="button" variant="outline" asChild>
          <Link to={`/${prefix}/recruitment/jobs`}>Back to Job Postings</Link>
        </Button>
      </RecruitmentPageShell>
    )
  }

  return (
    <RecruitmentPageShell
      activeSection="Hiring desk"
      trailing={
        <Button type="button" variant="outline" size="sm" className="gap-2" asChild>
          <Link to={`/${prefix}/recruitment/jobs`}>
            <ArrowLeft className="h-4 w-4" />
            Job Postings
          </Link>
        </Button>
      }
    >
      <div className="rounded-2xl border border-[#E2E6EF] bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[#17213A]">{job.title}</h2>
            <p className="mt-1 text-sm text-[#667085]">
              {job.department?.name ?? 'Department TBA'} · {job.location} ·{' '}
              {formatEmploymentType(job.employmentType)}
            </p>
          </div>
          <ApiJobStatusBadge status={job.status} />
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-[#E2E6EF] bg-[#F7F8FC] px-4 py-3">
            <p className="flex items-center gap-2 text-xs font-medium text-[#667085]">
              <Users className="h-3.5 w-3.5" />
              Applicants
            </p>
            <p className="text-2xl font-bold text-[#17213A]">{applications.length}</p>
          </div>
          <div className="rounded-xl border border-[#E2E6EF] bg-[#F7F8FC] px-4 py-3">
            <p className="text-xs font-medium text-[#667085]">In interview loop</p>
            <p className="text-2xl font-bold text-[#17213A]">{inInterviewCount}</p>
          </div>
          <div className="rounded-xl border border-[#E2E6EF] bg-[#F7F8FC] px-4 py-3">
            <p className="flex items-center gap-2 text-xs font-medium text-[#667085]">
              <CalendarDays className="h-3.5 w-3.5" />
              Application count
            </p>
            <p className="text-2xl font-bold text-[#17213A]">{job.applicationCount}</p>
          </div>
        </div>
      </div>

      <div className={RECRUITMENT_FILTER_BAR}>
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#667085]" />
          <Input
            className="pl-9"
            placeholder="Search applicants..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select value={stageFilter} onValueChange={setStageFilter}>
          <SelectTrigger className="w-full lg:w-44">
            <SelectValue placeholder="Stage" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All stages</SelectItem>
            {PIPELINE_STAGES.map((s) => (
              <SelectItem key={s} value={s}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button type="button" variant="outline" asChild>
          <Link to={`/${prefix}/recruitment/interviews?jobId=${encodeURIComponent(jobId)}`}>
            Open Interview Scheduling
          </Link>
        </Button>
      </div>

      {applicationsQuery.isError ? (
        <div className="space-y-3 rounded-2xl border border-red-200 bg-white p-6">
          <p role="alert" className="text-sm text-red-600">
            {getApiErrorMessage(applicationsQuery.error, 'Could not load applicants.')}
          </p>
          <Button type="button" variant="outline" onClick={() => void applicationsQuery.refetch()}>
            Retry
          </Button>
        </div>
      ) : (
        <div className={RECRUITMENT_TABLE_SHELL}>
          <Table>
            <TableHeader>
              <TableRow className="border-[#E2E6EF] bg-[#FAFBFD]">
                <TableHead>Candidate</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Stage</TableHead>
                <TableHead>Applied</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((application) => {
                const stage = applicationStage(application.status)
                return (
                  <TableRow key={application.id}>
                    <TableCell>
                      <p className="font-medium text-[#17213A]">{applicantName(application)}</p>
                      <p className="text-xs text-[#667085]">{applicantEmail(application)}</p>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{application.source.replaceAll('_', ' ')}</Badge>
                    </TableCell>
                    <TableCell>
                      <StageBadge stage={stage} />
                    </TableCell>
                    <TableCell className="text-sm text-[#667085]">
                      {application.appliedAt
                        ? new Date(application.appliedAt).toLocaleDateString()
                        : '—'}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button type="button" size="sm" variant="outline" asChild>
                        <Link
                          to={`/${prefix}/recruitment/interviews?jobId=${encodeURIComponent(jobId)}&applicationId=${encodeURIComponent(application.id)}`}
                        >
                          Schedule interview
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                )
              })}
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-10 text-center text-[#667085]">
                    No applicants match your filters.
                  </TableCell>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        </div>
      )}
    </RecruitmentPageShell>
  )
}

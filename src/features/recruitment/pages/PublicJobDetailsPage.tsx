import { ArrowLeft, Briefcase, MapPin } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'

import { HireKarmaMark } from '@/components/brand/HireKarmaMark'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { getApiErrorMessage } from '@/services/api/errors'

import { useGetPublicJobQuery } from '../api/jobsApi'
import {
  formatEmploymentType,
  formatExperience,
  formatSalary,
  formatWorkMode,
} from '../utils/jobFormat'

export function PublicJobDetailsPage() {
  const { jobPostingId = '' } = useParams()
  const query = useGetPublicJobQuery(jobPostingId, { skip: !jobPostingId })
  const job = query.data
  const status = (query.error as { status?: unknown } | undefined)?.status
  const unavailable = query.isError && status === 404

  return (
    <main className="min-h-screen bg-[#F5F7FB] text-[#17213A]">
      <header className="border-b border-[#E2E6EF] bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <Link to="/" aria-label="HRMS home" className="flex items-center gap-3">
            <HireKarmaMark className="h-11 w-11 rounded-xl" />
            <span>
              <span className="block text-base font-bold">HRMS</span>
              <span className="block text-xs text-[#667085]">Careers</span>
            </span>
          </Link>
          <Button type="button" variant="outline" asChild>
            <Link to="/">
              <ArrowLeft className="h-4 w-4" /> Sign in
            </Link>
          </Button>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        {query.isLoading ? (
          <section role="status" aria-label="Loading job details" className="space-y-5 rounded-2xl border border-[#E2E6EF] bg-white p-6 shadow-sm sm:p-10">
            <Skeleton className="h-8 w-2/3" />
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-32 w-full" />
          </section>
        ) : unavailable ? (
          <section role="alert" className="rounded-2xl border border-amber-200 bg-white p-8 text-center shadow-sm sm:p-12">
            <Briefcase className="mx-auto mb-4 h-10 w-10 text-amber-600" />
            <h1 className="text-2xl font-semibold">Job unavailable</h1>
            <p className="mx-auto mt-2 max-w-xl text-sm text-[#667085]">
              This job could not be found, is no longer published, or its application deadline has passed.
            </p>
          </section>
        ) : query.isError ? (
          <section role="alert" className="space-y-4 rounded-2xl border border-red-200 bg-white p-8 text-center shadow-sm sm:p-12">
            <h1 className="text-2xl font-semibold">Could not load this job</h1>
            <p className="text-sm text-[#667085]">
              {getApiErrorMessage(query.error, 'Please try again in a moment.')}
            </p>
            <Button type="button" variant="outline" onClick={() => void query.refetch()}>
              Retry
            </Button>
          </section>
        ) : job ? (
          <article className="overflow-hidden rounded-2xl border border-[#E2E6EF] bg-white shadow-sm">
            <div className="border-b border-[#E2E6EF] p-6 sm:p-10">
              <div className="mb-5 flex flex-wrap gap-2">
                <Badge variant="secondary">{formatEmploymentType(job.employmentType)}</Badge>
                <Badge variant="outline">{formatWorkMode(job.workMode)}</Badge>
              </div>
              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{job.title}</h1>
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-[#667085]">
                {job.department ? <span>{job.department}</span> : null}
                <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4" />{job.location}</span>
              </div>
            </div>

            <div className="space-y-8 p-6 sm:p-10">
              <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                <div><dt className="text-xs font-medium uppercase tracking-wide text-[#667085]">Experience</dt><dd className="mt-1">{formatExperience(job.minExperienceYears, job.maxExperienceYears)}</dd></div>
                <div><dt className="text-xs font-medium uppercase tracking-wide text-[#667085]">Salary</dt><dd className="mt-1">{formatSalary(job.salaryMin, job.salaryMax, job.salaryCurrency)}</dd></div>
                <div><dt className="text-xs font-medium uppercase tracking-wide text-[#667085]">Openings</dt><dd className="mt-1">{job.openings}</dd></div>
                <div><dt className="text-xs font-medium uppercase tracking-wide text-[#667085]">Application deadline</dt><dd className="mt-1">{job.applicationDeadline ?? 'Open'}</dd></div>
              </dl>

              {job.skills.length ? (
                <section>
                  <h2 className="mb-3 text-sm font-semibold">Skills</h2>
                  <div className="flex flex-wrap gap-2">{job.skills.map((skill) => <Badge key={skill} variant="outline">{skill}</Badge>)}</div>
                </section>
              ) : null}

              <section>
                <h2 className="mb-2 text-sm font-semibold">Description</h2>
                <p className="whitespace-pre-wrap text-sm leading-6 text-[#475467]">{job.description}</p>
              </section>

              {job.requirements ? (
                <section>
                  <h2 className="mb-2 text-sm font-semibold">Requirements</h2>
                  <p className="whitespace-pre-wrap text-sm leading-6 text-[#475467]">{job.requirements}</p>
                </section>
              ) : null}
            </div>

            <footer className="border-t border-[#E2E6EF] bg-slate-50 px-6 py-4 text-sm text-[#667085] sm:px-10">
              Sign in to your employee account to apply for internal openings.
            </footer>
          </article>
        ) : null}
      </div>
    </main>
  )
}

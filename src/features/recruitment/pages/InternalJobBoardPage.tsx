/** Internal job board for Managers and Employees. */
import {
  Briefcase,
  CalendarDays,
  Copy,
  Loader2,
  MapPin,
  Search,
  UserPlus,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'

import { useAuthenticatedUser } from '@/features/auth/hooks/useAuthenticatedUser'
import { useListDepartmentsQuery } from '@/features/organization/api/departmentsApi'
import { useOptionalFeatureAccess } from '@/features/rbac/hooks/useFeatureAccess'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  SmoothRefreshButton,
  SmoothRefreshFrame,
  useSmoothRefresh,
} from '@/components/ui/smooth-refresh'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { TablePagination } from '@/components/ui/table-pagination'
import { ToastBanner, useToast } from '@/hooks/useToast'
import { getApiErrorMessage } from '@/services/api/errors'

import {
  useCreateApplicationMutation,
  useListMyApplicationsQuery,
} from '../api/applicationsApi'
import { useGetMyCandidateQuery } from '../api/candidatesApi'
import { JOBS_PAGE_SIZE, useListJobsQuery } from '../api/jobsApi'
import type {
  BackendJob,
  JobEmploymentType,
  JobWorkMode,
} from '../api/jobsApi.types'
import { RecruitmentPageShell } from '../components'
import { ApiJobStatusBadge } from '../components/jobs/ApiJobStatusBadge'
import { RECRUITMENT_CARD, RECRUITMENT_FILTER_BAR } from '../components/shared/recruitmentUi'
import {
  formatEmploymentType,
  formatExperience,
  formatPostedDate,
  formatSalary,
  formatWorkMode,
} from '../utils/jobFormat'
import { resolveDepartmentFilterOptions } from '../utils/departmentFilterOptions'
import {
  createSubmitGuard,
  resolveCandidateFromMe,
  submitInternalApplication,
} from '../utils/internalApply'
import { copyPublicJobUrl, getPublicJobUrl } from '../utils/jobShare'
import {
  internalApplicationsPath,
  internalJobsPath,
  recruitmentWorkspacePrefix,
} from '../utils/recruitmentRoutes'

const SEARCH_DEBOUNCE_MS = 350
const ALL = '__all__'
const EMPLOYMENT_TYPES: JobEmploymentType[] = [
  'FULL_TIME',
  'PART_TIME',
  'CONTRACT',
  'INTERN',
  'TEMPORARY',
]
const WORK_MODES: JobWorkMode[] = ['ONSITE', 'REMOTE', 'HYBRID']

type Notice = { tone: 'success' | 'error'; text: string }

export function InternalJobBoardPage() {
  const { pathname } = useLocation()
  const prefix = recruitmentWorkspacePrefix(pathname)
  const employeeView = prefix === 'employee'
  const { user } = useAuthenticatedUser()
  const { message: toastMessage, tone: toastTone, toast } = useToast()
  const { canAccess } = useOptionalFeatureAccess()
  const canListDepartments = canAccess('employee.organization.edit')

  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [employmentType, setEmploymentType] = useState(ALL)
  const [workMode, setWorkMode] = useState(ALL)
  const [departmentId, setDepartmentId] = useState(ALL)
  const [locationFilter, setLocationFilter] = useState('')
  const [selected, setSelected] = useState<BackendJob | null>(null)
  const [referenceName, setReferenceName] = useState('')
  const [referenceEmail, setReferenceEmail] = useState('')
  const [coverLetter, setCoverLetter] = useState('')
  const [applyError, setApplyError] = useState<string | null>(null)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [applying, setApplying] = useState(false)
  const [guard] = useState(() => createSubmitGuard())

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim())
      setPage(1)
    }, SEARCH_DEBOUNCE_MS)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  const departmentsQuery = useListDepartmentsQuery(
    {
      isActive: true,
      limit: 100,
      page: 1,
      sortBy: 'name',
      sortOrder: 'asc',
    },
    { skip: !canListDepartments },
  )

  const list = useListJobsQuery({
    page,
    limit: JOBS_PAGE_SIZE,
    status: 'PUBLISHED',
    isActive: true,
    ...(search ? { search } : {}),
    ...(employmentType !== ALL
      ? { employmentType: employmentType as JobEmploymentType }
      : {}),
    ...(workMode !== ALL ? { workMode: workMode as JobWorkMode } : {}),
    ...(departmentId !== ALL ? { departmentId } : {}),
    sortBy: 'createdAt',
    sortOrder: 'desc',
  })

  const departmentOptions = useMemo(
    () =>
      resolveDepartmentFilterOptions({
        canListDepartments,
        catalogItems: departmentsQuery.data?.items,
        jobs: list.data?.items,
        selectedDepartmentId: departmentId,
        selectedDepartment:
          list.data?.items.find((job) => job.departmentId === departmentId)?.department ??
          null,
      }),
    [canListDepartments, departmentsQuery.data?.items, list.data?.items, departmentId],
  )

  const email = user?.email?.trim() ?? ''
  const myCandidate = useGetMyCandidateQuery(undefined, {
    skip: !email || employeeView,
  })
  const candidateLookupStatus = (myCandidate.error as { status?: unknown } | undefined)?.status
  const candidateResolution = useMemo(
    () =>
      resolveCandidateFromMe({
        email,
        candidate: myCandidate.data,
        fetchError: myCandidate.isError ? myCandidate.error : undefined,
        is404: myCandidate.isError && candidateLookupStatus === 404,
        is403: myCandidate.isError && candidateLookupStatus === 403,
        isLoading:
          Boolean(email) &&
          (myCandidate.isLoading || myCandidate.isFetching) &&
          !myCandidate.data &&
          !myCandidate.isError,
      }),
    [
      email,
      myCandidate.data,
      myCandidate.isError,
      myCandidate.error,
      myCandidate.isLoading,
      myCandidate.isFetching,
      candidateLookupStatus,
    ],
  )
  const canApplyWithCandidate = candidateResolution.status === 'resolved'
  const myApplications = useListMyApplicationsQuery(
    { limit: 100, page: 1 },
    { skip: !email || employeeView },
  )
  const appliedJobIds = useMemo(() => {
    const ids = new Set<string>()
    for (const application of myApplications.data?.items ?? []) {
      if (application.status !== 'WITHDRAWN' && application.status !== 'REJECTED') {
        ids.add(application.jobPostingId)
      }
    }
    return ids
  }, [myApplications.data?.items])
  const [createApplication] = useCreateApplicationMutation()

  const items = useMemo(() => {
    const rows = list.data?.items ?? []
    const location = locationFilter.trim().toLowerCase()
    if (!location) return rows
    return rows.filter((job) => job.location.toLowerCase().includes(location))
  }, [list.data?.items, locationFilter])

  const pagination = list.data?.pagination
  const totalPages = pagination?.totalPages ?? 0
  const refresh = useSmoothRefresh({
    isFetching:
      (list.isFetching && Boolean(list.data)) ||
      (!employeeView && myCandidate.isFetching && Boolean(myCandidate.data)),
  })

  const handleApply = async (job: BackendJob) => {
    setNotice(null)
    setApplyError(null)
    if (candidateResolution.status !== 'resolved') {
      setNotice({
        tone: 'error',
        text:
          candidateResolution.status === 'missing' ||
          candidateResolution.status === 'inactive' ||
          candidateResolution.status === 'error'
            ? candidateResolution.message
            : candidateResolution.status === 'pending'
              ? 'Still looking up your candidate profile. Try again in a moment.'
              : 'Cannot resolve candidate profile.',
      })
      return
    }

    setApplying(true)
    const outcome = await submitInternalApplication({
      jobPostingId: job.id,
      candidateId: candidateResolution.candidateId,
      referenceName,
      referenceEmail,
      coverLetter,
      guard,
      send: (body) => createApplication(body),
    })
    setApplying(false)
    if (outcome.status === 'busy') return
    if (outcome.status === 'blocked') {
      setApplyError(outcome.message)
      return
    }
    if (outcome.status === 'success') {
      setNotice({ tone: 'success', text: `Application submitted for “${job.title}”.` })
      setReferenceName('')
      setReferenceEmail('')
      setCoverLetter('')
      setSelected(null)
      return
    }
    setNotice({ tone: 'error', text: outcome.message })
  }

  const handleCopyJobLink = async (jobPostingId: string) => {
    try {
      await copyPublicJobUrl(jobPostingId)
      toast('Job link copied to clipboard.', 'success')
    } catch {
      try {
        const url = getPublicJobUrl(jobPostingId)
        toast(`Clipboard access failed. Copy this link manually: ${url}`, 'warning')
      } catch {
        toast('Could not create a public job link. Check the frontend URL configuration.', 'error')
      }
    }
  }

  const publicJobUrl = selected
    ? (() => {
        try {
          return getPublicJobUrl(selected.id)
        } catch {
          return ''
        }
      })()
    : ''

  return (
    <RecruitmentPageShell
      activeSection="Internal Jobs"
      trailing={
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" asChild>
            <Link to={internalApplicationsPath(prefix)}>My applications</Link>
          </Button>
          <SmoothRefreshButton
            isRefreshing={refresh.isRefreshing}
            disabled={list.isLoading}
            onRefresh={() =>
              void refresh.run(async () => {
                const tasks: Array<Promise<unknown>> = [list.refetch()]
                if (!employeeView) {
                  tasks.push(myCandidate.refetch(), myApplications.refetch())
                }
                await Promise.all(tasks)
              })
            }
          />
        </div>
      }
    >
      <p className="rounded-xl border border-[#CCFBF1] bg-[#F0FDFA] px-4 py-3 text-sm text-[#0F766E]">
        {employeeView
          ? 'Browse published internal openings and refer a candidate. Draft and inactive jobs are hidden.'
          : 'Browse published internal openings and apply with your linked recruitment candidate profile. Draft and inactive jobs are hidden.'}
      </p>

      {notice ? (
        <p
          role="status"
          className={
            notice.tone === 'success'
              ? 'rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900'
              : 'rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700'
          }
        >
          {notice.text}
        </p>
      ) : null}

      {!employeeView && email && candidateResolution.status === 'pending' ? (
        <p role="status" className="rounded-xl border border-[#E2E6EF] bg-white px-4 py-3 text-sm text-[#667085]">
          Looking up your linked candidate profile…
        </p>
      ) : null}

      {!employeeView && email &&
      (candidateResolution.status === 'missing' ||
        candidateResolution.status === 'inactive' ||
        candidateResolution.status === 'error') ? (
        <div role="status" className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <p>{candidateResolution.message}</p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => void myCandidate.refetch()} disabled={myCandidate.isFetching}>
              Retry profile lookup
            </Button>
            <Button type="button" variant="outline" size="sm" asChild>
              <Link to="/contact-administrator">Contact HR / Administrator</Link>
            </Button>
          </div>
        </div>
      ) : null}

      <div className={RECRUITMENT_FILTER_BAR}>
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-text-secondary" />
          <Input className="pl-9" placeholder="Search title, location, description..." value={searchInput} onChange={(event) => setSearchInput(event.target.value)} />
        </div>
        <Input
          className="w-full lg:w-44"
          placeholder="Filter location"
          value={locationFilter}
          onChange={(event) => {
            setLocationFilter(event.target.value)
            setPage(1)
          }}
        />
        <Select value={employmentType} onValueChange={(value) => { setEmploymentType(value); setPage(1) }}>
          <SelectTrigger className="w-full lg:w-44"><SelectValue placeholder="Employment type" /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All types</SelectItem>
            {EMPLOYMENT_TYPES.map((type) => <SelectItem key={type} value={type}>{formatEmploymentType(type)}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={workMode} onValueChange={(value) => { setWorkMode(value); setPage(1) }}>
          <SelectTrigger className="w-full lg:w-36"><SelectValue placeholder="Work mode" /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All modes</SelectItem>
            {WORK_MODES.map((mode) => <SelectItem key={mode} value={mode}>{formatWorkMode(mode)}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={departmentId} onValueChange={(value) => { setDepartmentId(value); setPage(1) }}>
          <SelectTrigger className="w-full lg:w-52"><SelectValue placeholder="Department" /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All departments</SelectItem>
            {departmentOptions.map((department) => <SelectItem key={department.id} value={department.id}>{department.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <SmoothRefreshFrame refreshing={refresh.isRefreshing}>
      {list.isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Skeleton className="h-56 w-full" />
          <Skeleton className="h-56 w-full" />
        </div>
      ) : list.isError ? (
        <div className="space-y-3 rounded-2xl border border-red-200 bg-white p-6">
          <p role="alert" className="text-sm text-red-600">{getApiErrorMessage(list.error, 'Could not load internal jobs.')}</p>
          <Button type="button" variant="outline" onClick={() => void list.refetch()}>Retry</Button>
        </div>
      ) : items.length === 0 ? (
        <div className={`${RECRUITMENT_CARD} flex flex-col items-center gap-3 p-10 text-center`}>
          <Briefcase className="h-10 w-10 text-[#14B8A6]" />
          <p className="text-sm text-slate-600">No published internal jobs match these filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {items.map((job) => (
            <article
              key={job.id}
              className={
                RECRUITMENT_CARD +
                ' group flex h-full min-w-0 flex-col border-l-4 border-l-teal-500 transition-shadow hover:shadow-md'
              }
            >
              <div className="flex flex-1 flex-col gap-2.5 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold tracking-tight text-[#17213A]">
                        {job.title}
                      </h3>
                      <ApiJobStatusBadge status={job.status} />
                    </div>
                    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#667085]">
                      <span className="inline-flex items-center gap-1">
                        <Briefcase className="h-3.5 w-3.5 shrink-0 text-teal-500" />
                        {job.department?.name ?? 'Department TBA'}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-teal-500" />
                        {job.location}
                      </span>
                    </p>
                  </div>
                  <div className="shrink-0 rounded-lg bg-teal-50 px-2.5 py-1.5 text-center">
                    <p className="text-sm font-semibold leading-none text-teal-700">
                      {job.openings}
                    </p>
                    <p className="mt-0.5 text-xs font-medium uppercase tracking-wide text-teal-700">
                      {job.openings === 1 ? 'opening' : 'openings'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Badge variant="secondary">{formatEmploymentType(job.employmentType)}</Badge>
                  <Badge variant="outline">{formatWorkMode(job.workMode)}</Badge>
                  <Badge variant="outline">
                    {formatExperience(job.minExperienceYears, job.maxExperienceYears)}
                  </Badge>
                </div>

                {job.skills.length ? (
                  <p className="line-clamp-1 text-xs text-[#667085]">
                    Skills: {job.skills.join(', ')}
                  </p>
                ) : null}

                <p className="line-clamp-2 text-sm leading-snug text-slate-600">
                  {job.description}
                </p>

                <p className="inline-flex items-center gap-1 text-xs text-[#667085]">
                  <CalendarDays className="h-3.5 w-3.5 shrink-0" />
                  Deadline: {job.applicationDeadline ?? 'Open'} · Posted{' '}
                  {formatPostedDate(job.createdAt)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-[#E2E6EF] bg-[#FAFBFD] px-4 py-2.5">
                <Button type="button" variant="outline" size="sm" onClick={() => setSelected(job)}>
                  View details
                </Button>
                {employeeView ? (
                  <Button
                    type="button"
                    size="sm"
                    className="bg-[#0F766E] hover:bg-[#0D9488]"
                    asChild
                  >
                    <Link
                      to={
                        internalJobsPath(prefix) +
                        '/' +
                        encodeURIComponent(job.id) +
                        '/refer'
                      }
                    >
                      <UserPlus className="h-4 w-4" />
                      Refer a candidate
                    </Link>
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    className="bg-[#0F766E] hover:bg-[#0D9488]"
                    disabled={
                      appliedJobIds.has(job.id) || applying || !canApplyWithCandidate
                    }
                    onClick={() => void handleApply(job)}
                  >
                    {appliedJobIds.has(job.id) ? (
                      'Already applied'
                    ) : applying ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" /> Applying...
                      </>
                    ) : (
                      'Apply Now'
                    )}
                  </Button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
      </SmoothRefreshFrame>

      {pagination && totalPages > 0 ? (
        <TablePagination className="mt-2" page={page} totalPages={totalPages} total={pagination.total} itemLabel="jobs" disabled={list.isFetching} onPageChange={setPage} />
      ) : null}

      {selected ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center">
          <div role="dialog" aria-modal="true" className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#E2E6EF] bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold text-[#17213A]">{selected.title}</h2>
                <p className="text-sm text-[#667085]">{selected.department?.name ?? '—'} · {selected.location}</p>
              </div>
              <Button type="button" variant="ghost" onClick={() => setSelected(null)}>Close</Button>
            </div>
            <div className="mb-4 flex flex-wrap gap-2">
              <ApiJobStatusBadge status={selected.status} />
              <Badge variant="secondary">{formatEmploymentType(selected.employmentType)}</Badge>
              <Badge variant="outline">{formatWorkMode(selected.workMode)}</Badge>
            </div>
            <dl className="mb-4 grid gap-3 text-sm sm:grid-cols-2">
              <div><dt className="text-xs uppercase tracking-wide text-slate-400">Experience</dt><dd>{formatExperience(selected.minExperienceYears, selected.maxExperienceYears)}</dd></div>
              <div><dt className="text-xs uppercase tracking-wide text-slate-400">Salary</dt><dd>{formatSalary(selected.salaryMin, selected.salaryMax, selected.salaryCurrency)}</dd></div>
              <div><dt className="text-xs uppercase tracking-wide text-slate-400">Openings</dt><dd>{selected.openings}</dd></div>
              <div><dt className="text-xs uppercase tracking-wide text-slate-400">Deadline</dt><dd>{selected.applicationDeadline ?? '—'}</dd></div>
              <div><dt className="text-xs uppercase tracking-wide text-slate-400">Skills</dt><dd>{selected.skills.length ? selected.skills.join(', ') : '—'}</dd></div>
              <div><dt className="text-xs uppercase tracking-wide text-slate-400">Posted</dt><dd>{formatPostedDate(selected.createdAt)}</dd></div>
            </dl>
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-400">Job description</p>
            <p className="mb-4 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">{selected.description}</p>
            {selected.requirements ? <p className="mb-4 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700"><span className="font-medium text-[#17213A]">Requirements: </span>{selected.requirements}</p> : null}

            {employeeView ? (
              <div className="space-y-4">
                <div className="space-y-2">
                  <label htmlFor="share-job-url" className="block text-sm font-medium text-[#17213A]">Shareable job link</label>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Input id="share-job-url" readOnly value={publicJobUrl || 'Share URL is unavailable. Check frontend URL configuration.'} className="min-w-0 flex-1" />
                    <Button type="button" variant="outline" onClick={() => void handleCopyJobLink(selected.id)}><Copy className="h-4 w-4" /> Copy Link</Button>
                  </div>
                </div>
                <div className="flex justify-end">
                  <Button type="button" variant="outline" asChild><Link to={`${internalJobsPath(prefix)}/${encodeURIComponent(selected.id)}/refer`}>Refer a candidate</Link></Button>
                </div>
              </div>
            ) : (
              <>
                <div className="mb-3 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-[#17213A]" htmlFor="apply-reference-name">Reference Name <span className="font-normal text-[#667085]">(Optional)</span></label>
                    <input id="apply-reference-name" className="w-full rounded-xl border border-[#E2E6EF] px-3 py-2 text-sm" value={referenceName} onChange={(event) => { setReferenceName(event.target.value); if (applyError) setApplyError(null) }} placeholder="Enter reference person's name" autoComplete="name" disabled={applying} />
                  </div>
                  <div>
                    <label className="mb-2 block text-sm font-medium text-[#17213A]" htmlFor="apply-reference-email">Reference Email ID <span className="font-normal text-[#667085]">(Optional)</span></label>
                    <input id="apply-reference-email" type="email" className="w-full rounded-xl border border-[#E2E6EF] px-3 py-2 text-sm" value={referenceEmail} onChange={(event) => { setReferenceEmail(event.target.value); if (applyError) setApplyError(null) }} placeholder="Enter reference person's email" autoComplete="email" disabled={applying} />
                  </div>
                </div>
                <label className="mb-2 block text-sm font-medium text-[#17213A]" htmlFor="cover-letter">Cover Letter <span className="font-normal text-[#667085]">(Optional)</span></label>
                <textarea id="cover-letter" className="mb-3 min-h-24 w-full rounded-xl border border-[#E2E6EF] px-3 py-2 text-sm" value={coverLetter} onChange={(event) => { setCoverLetter(event.target.value); if (applyError) setApplyError(null) }} placeholder="Add a short note for HR..." disabled={applying} />
                {applyError ? <p role="alert" className="mb-3 text-sm text-red-600">{applyError}</p> : null}
                <div className="flex flex-wrap justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => void handleCopyJobLink(selected.id)}><Copy className="h-4 w-4" /> Copy Job Link</Button>
                  <Button type="button" variant="outline" onClick={() => setSelected(null)}>Cancel</Button>
                  <Button type="button" className="bg-[#0F766E] hover:bg-[#0D9488]" disabled={applying || appliedJobIds.has(selected.id) || !canApplyWithCandidate} onClick={() => void handleApply(selected)}>
                    {appliedJobIds.has(selected.id) ? 'Already applied' : applying ? 'Submitting...' : 'Apply Now'}
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      ) : null}
      <ToastBanner message={toastMessage} tone={toastTone} />
    </RecruitmentPageShell>
  )
}

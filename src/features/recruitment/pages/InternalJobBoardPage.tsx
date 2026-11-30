/**
 * Internal job board for Managers and Employees — browse eligible jobs and share links.
 * Eligible = status PUBLISHED and isActive true (production list filters).
 */
import { Briefcase, Copy, RefreshCw, Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'

import { useListDepartmentsQuery } from '@/features/organization/api/departmentsApi'
import { useOptionalFeatureAccess } from '@/features/rbac/hooks/useFeatureAccess'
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
import { Skeleton } from '@/components/ui/skeleton'
import { TablePagination } from '@/components/ui/table-pagination'
import { getApiErrorMessage } from '@/services/api/errors'
import { ToastBanner, useToast } from '@/hooks/useToast'

import { JOBS_PAGE_SIZE, useListJobsQuery } from '../api/jobsApi'
import type {
  BackendJob,
  JobEmploymentType,
  JobWorkMode,
} from '../api/jobsApi.types'
import { RecruitmentPageShell } from '../components'
import { ApiJobStatusBadge } from '../components/jobs/ApiJobStatusBadge'
import { RECRUITMENT_CARD, RECRUITMENT_FILTER_BAR } from '../components/shared/recruitmentUi'
import { formatEmploymentType, formatExperience, formatPostedDate, formatSalary, formatWorkMode } from '../utils/jobFormat'
import { resolveDepartmentFilterOptions } from '../utils/departmentFilterOptions'
import { copyPublicJobUrl, getPublicJobUrl } from '../utils/jobShare'
import { internalApplicationsPath, internalJobsPath, recruitmentWorkspacePrefix } from '../utils/recruitmentRoutes'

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

export function InternalJobBoardPage() {
  const { pathname } = useLocation()
  const prefix = recruitmentWorkspacePrefix(pathname)
  const { message: toastMessage, tone: toastTone, toast } = useToast()
  const { canAccess } = useOptionalFeatureAccess()
  // OpenAPI: GET /departments → 403 Missing departments:manage.
  // employee.organization.edit maps to that code; Employees do not receive it.
  const canListDepartments = canAccess('employee.organization.edit')

  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [employmentType, setEmploymentType] = useState(ALL)
  const [workMode, setWorkMode] = useState(ALL)
  const [departmentId, setDepartmentId] = useState(ALL)
  const [locationFilter, setLocationFilter] = useState('')
  const [selected, setSelected] = useState<BackendJob | null>(null)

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
    [
      canListDepartments,
      departmentsQuery.data?.items,
      list.data?.items,
      departmentId,
    ],
  )

  const items = useMemo(() => {
    const rows = list.data?.items ?? []
    const loc = locationFilter.trim().toLowerCase()
    if (!loc) return rows
    return rows.filter((job) => job.location.toLowerCase().includes(loc))
  }, [list.data?.items, locationFilter])

  const pagination = list.data?.pagination
  const totalPages = pagination?.totalPages ?? 0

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

  return (
    <RecruitmentPageShell
      activeSection="Internal Jobs"
      trailing={
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" asChild>
            <Link to={internalApplicationsPath(prefix)}>My applications</Link>
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              void list.refetch()
            }}
            disabled={list.isFetching}
          >
            <RefreshCw
              className={`h-4 w-4 ${list.isFetching ? 'animate-spin' : ''}`}
            />
            Refresh
          </Button>
        </div>
      }
    >
      <p className="rounded-xl border border-[#CCFBF1] bg-[#F0FDFA] px-4 py-3 text-sm text-[#0F766E]">
        Browse published internal openings and share job details. Draft and inactive jobs are hidden.
      </p>

      <div className={RECRUITMENT_FILTER_BAR}>
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-text-secondary" />
          <Input
            className="pl-9"
            placeholder="Search title, location, description..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>
        <Input
          className="w-full lg:w-44"
          placeholder="Filter location"
          value={locationFilter}
          onChange={(e) => {
            setLocationFilter(e.target.value)
            setPage(1)
          }}
        />
        <Select
          value={employmentType}
          onValueChange={(value) => {
            setEmploymentType(value)
            setPage(1)
          }}
        >
          <SelectTrigger className="w-full lg:w-44">
            <SelectValue placeholder="Employment type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All types</SelectItem>
            {EMPLOYMENT_TYPES.map((type) => (
              <SelectItem key={type} value={type}>
                {formatEmploymentType(type)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={workMode}
          onValueChange={(value) => {
            setWorkMode(value)
            setPage(1)
          }}
        >
          <SelectTrigger className="w-full lg:w-36">
            <SelectValue placeholder="Work mode" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All modes</SelectItem>
            {WORK_MODES.map((mode) => (
              <SelectItem key={mode} value={mode}>
                {formatWorkMode(mode)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={departmentId}
          onValueChange={(value) => {
            setDepartmentId(value)
            setPage(1)
          }}
        >
          <SelectTrigger className="w-full lg:w-52">
            <SelectValue placeholder="Department" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All departments</SelectItem>
            {departmentOptions.map((dept) => (
              <SelectItem key={dept.id} value={dept.id}>
                {dept.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {list.isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      ) : list.isError ? (
        <div className="space-y-3 rounded-2xl border border-red-200 bg-white p-6">
          <p role="alert" className="text-sm text-red-600">
            {getApiErrorMessage(list.error, 'Could not load internal jobs.')}
          </p>
          <Button type="button" variant="outline" onClick={() => void list.refetch()}>
            Retry
          </Button>
        </div>
      ) : items.length === 0 ? (
        <div className={`${RECRUITMENT_CARD} flex flex-col items-center gap-3 p-10 text-center`}>
          <Briefcase className="h-10 w-10 text-[#14B8A6]" />
          <p className="text-sm text-slate-600">No published internal jobs match these filters.</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((job) => {
            return (
              <article key={job.id} className={RECRUITMENT_CARD}>
                <div className="space-y-3 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="text-lg font-semibold text-[#17213A]">{job.title}</h3>
                      <p className="text-sm text-[#667085]">
                        {job.department?.name ?? 'Department TBA'} · {job.location}
                      </p>
                    </div>
                    <ApiJobStatusBadge status={job.status} />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="secondary">{formatEmploymentType(job.employmentType)}</Badge>
                    <Badge variant="outline">{formatWorkMode(job.workMode)}</Badge>
                    <Badge variant="outline">
                      {formatExperience(job.minExperienceYears, job.maxExperienceYears)}
                    </Badge>
                    <Badge variant="outline">{job.openings} opening{job.openings === 1 ? '' : 's'}</Badge>
                  </div>
                  {job.skills.length ? (
                    <p className="line-clamp-2 text-xs text-[#667085]">
                      Skills: {job.skills.join(', ')}
                    </p>
                  ) : null}
                  <p className="line-clamp-3 text-sm text-slate-600">{job.description}</p>
                  <p className="text-xs text-[#667085]">
                    Deadline: {job.applicationDeadline ?? 'Open'} · Posted{' '}
                    {formatPostedDate(job.createdAt)}
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setSelected(job)
                      }}
                    >
                      View details
                    </Button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {pagination && totalPages > 0 ? (
        <TablePagination
          className="mt-2"
          page={page}
          totalPages={totalPages}
          total={pagination.total}
          itemLabel="jobs"
          disabled={list.isFetching}
          onPageChange={setPage}
        />
      ) : null}

      {selected ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center">
          <div
            role="dialog"
            aria-modal="true"
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#E2E6EF] bg-white p-6 shadow-xl"
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold text-[#17213A]">{selected.title}</h2>
                <p className="text-sm text-[#667085]">
                  {selected.department?.name ?? '—'} · {selected.location}
                </p>
              </div>
              <Button type="button" variant="ghost" onClick={() => setSelected(null)}>
                Close
              </Button>
            </div>
            <div className="mb-4 flex flex-wrap gap-2">
              <ApiJobStatusBadge status={selected.status} />
              <Badge variant="secondary">{formatEmploymentType(selected.employmentType)}</Badge>
              <Badge variant="outline">{formatWorkMode(selected.workMode)}</Badge>
            </div>
            <dl className="mb-4 grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs uppercase tracking-wide text-slate-400">Experience</dt>
                <dd>
                  {formatExperience(selected.minExperienceYears, selected.maxExperienceYears)}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-slate-400">Salary</dt>
                <dd>
                  {formatSalary(
                    selected.salaryMin,
                    selected.salaryMax,
                    selected.salaryCurrency,
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-slate-400">Openings</dt>
                <dd>{selected.openings}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-slate-400">Deadline</dt>
                <dd>{selected.applicationDeadline ?? '—'}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-slate-400">Skills</dt>
                <dd>{selected.skills.length ? selected.skills.join(', ') : '—'}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-slate-400">Posted</dt>
                <dd>{formatPostedDate(selected.createdAt)}</dd>
              </div>
            </dl>
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-400">Job description</p>
            <p className="mb-4 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">{selected.description}</p>
            {selected.requirements ? (
              <p className="mb-4 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">
                <span className="font-medium text-[#17213A]">Requirements: </span>
                {selected.requirements}
              </p>
            ) : null}
            <div className="mb-5 space-y-2">
              <label htmlFor="share-job-url" className="block text-sm font-medium text-[#17213A]">Shareable job link</label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input id="share-job-url" readOnly value={(() => {
                  try { return getPublicJobUrl(selected.id) } catch { return 'Share URL is unavailable. Check frontend URL configuration.' }
                })()} className="min-w-0 flex-1" />
                <Button type="button" variant="outline" onClick={() => void handleCopyJobLink(selected.id)}>
                  <Copy className="h-4 w-4" /> Copy Link
                </Button>
              </div>
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <Button type="button" variant="outline" asChild>
                <Link to={`${internalJobsPath(prefix)}/${encodeURIComponent(selected.id)}/refer`}>
                  Refer a candidate
                </Link>
              </Button>
            </div>
          </div>
        </div>
      ) : null}
      <ToastBanner message={toastMessage} tone={toastTone} />
    </RecruitmentPageShell>
  )
}

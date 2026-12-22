import { ChevronsUpDown, Pencil, Plus } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

import { Feature } from '@/features/rbac/components/Feature'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  SmoothRefreshButton,
  SmoothRefreshFrame,
  useSmoothRefresh,
} from '@/components/ui/smooth-refresh'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Skeleton } from '@/components/ui/skeleton'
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
import { Textarea } from '@/components/ui/textarea'
import { getApiErrorMessage } from '@/services/api/errors'
import { EMPLOYEE_MAX_TAKE, useListEmployeesQuery } from '@/features/employees/api/employeesApi'

import { useListApplicationsQuery } from '../api/applicationsApi'
import type { BackendApplication } from '../api/applicationsApi.types'
import {
  useConvertReferralMutation,
  useListReferralsQuery,
  type ReferralRecord,
} from '../api/referralsApi'
import {
  INTERVIEWS_PAGE_SIZE,
  useAssignInterviewersMutation,
  useCreateInterviewMutation,
  useListInterviewsQuery,
  useUpdateInterviewMutation,
} from '../api/interviewsApi'
import type { BackendInterview } from '../api/interviewsApi.types'
import { JOBS_PAGE_SIZE, useListJobsQuery } from '../api/jobsApi'
import { RecruitmentPageShell } from '../components'
import { RECRUITMENT_FILTER_BAR, RECRUITMENT_INFO_NOTE } from '../components/shared/recruitmentUi'
import { getInterviewErrorMessage } from '../api/interviewsApi'

const INTERVIEW_READY_STATUSES = new Set(['SCREENING', 'SHORTLISTED', 'INTERVIEW'])

type InterviewModeOption = 'ONLINE' | 'ONSITE'

type InterviewForm = {
  /** Person key: ATS candidate id, `referral:<id>`, or ATS id when editing. */
  candidateId: string
  jobPostingId: string
  round: string
  scheduledAt: string
  endAt: string
  mode: InterviewModeOption
  location: string
  meetingLink: string
  notes: string
  status: string
  interviewerEmployeeIds: string[]
}

type CandidateJobOption = {
  jobPostingId: string
  jobTitle: string
  /** `app:<applicationId>` or `referral:<referralId>` used when creating the interview. */
  sourceValue: string
}

type CandidatePersonOption = {
  key: string
  name: string
  jobs: CandidateJobOption[]
}

const emptyForm: InterviewForm = {
  candidateId: '',
  jobPostingId: '',
  round: 'Round 1',
  scheduledAt: '',
  endAt: '',
  mode: 'ONLINE',
  location: '',
  meetingLink: '',
  notes: '',
  status: 'SCHEDULED',
  interviewerEmployeeIds: [],
}

/** Convert API UTC/ISO timestamps into values for `<input type="datetime-local">` (local timezone). */
function toDateTimeLocalValue(iso: string | null | undefined): string {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function resolveInterviewMode(item: BackendInterview): InterviewModeOption {
  if (item.meetingLink?.trim()) return 'ONLINE'
  if (item.location?.trim()) return 'ONSITE'
  return 'ONLINE'
}

function interviewToForm(item: BackendInterview): InterviewForm {
  return {
    candidateId: item.candidateId ?? '',
    jobPostingId: item.jobPostingId ?? '',
    round: item.round ?? '',
    scheduledAt: toDateTimeLocalValue(item.scheduledAt),
    endAt: toDateTimeLocalValue(item.endAt),
    mode: resolveInterviewMode(item),
    location: item.location ?? '',
    meetingLink: item.meetingLink ?? '',
    notes: item.notes ?? '',
    status: item.status ?? 'SCHEDULED',
    interviewerEmployeeIds: [...item.interviewerIds],
  }
}

function sameIdSet(left: string[], right: string[]) {
  if (left.length !== right.length) return false
  const rightSet = new Set(right)
  return left.every((id) => rightSet.has(id))
}

function buildCandidatePeople(
  applications: BackendApplication[],
  referrals: ReferralRecord[],
  jobFilter: string,
): CandidatePersonOption[] {
  const people = new Map<string, CandidatePersonOption>()

  for (const application of applications) {
    if (!INTERVIEW_READY_STATUSES.has(application.status)) continue
    if (jobFilter !== '__all__' && application.jobPostingId !== jobFilter) continue

    const key = application.candidateId
    const name =
      application.candidate?.fullName?.trim() ||
      application.candidate?.email?.trim() ||
      'Candidate'
    const job: CandidateJobOption = {
      jobPostingId: application.jobPostingId,
      jobTitle: application.jobPosting?.title?.trim() || 'Job',
      sourceValue: `app:${application.id}`,
    }

    const existing = people.get(key)
    if (!existing) {
      people.set(key, { key, name, jobs: [job] })
      continue
    }
    if (!existing.jobs.some((item) => item.jobPostingId === job.jobPostingId)) {
      existing.jobs.push(job)
    }
  }

  const coveredEmails = new Set(
    applications
      .filter((application) => INTERVIEW_READY_STATUSES.has(application.status))
      .map((application) => application.candidate?.email?.trim().toLowerCase())
      .filter((email): email is string => Boolean(email)),
  )

  for (const referral of referrals) {
    if (referral.status !== 'NEW' && referral.status !== 'UNDER_REVIEW') continue
    if (jobFilter !== '__all__' && referral.jobPosting.id !== jobFilter) continue
    if (coveredEmails.has(referral.candidateEmail.trim().toLowerCase())) continue

    const key = `referral:${referral.id}`
    const job: CandidateJobOption = {
      jobPostingId: referral.jobPosting.id,
      jobTitle: `${referral.jobPosting.title} (Referral)`,
      sourceValue: key,
    }
    people.set(key, {
      key,
      name: referral.candidateName.trim() || referral.candidateEmail,
      jobs: [job],
    })
  }

  return [...people.values()]
    .map((person) => ({
      ...person,
      jobs: [...person.jobs].sort((a, b) => a.jobTitle.localeCompare(b.jobTitle)),
    }))
    .sort((a, b) => a.name.localeCompare(b.name))
}

function resolveSourceValue(
  people: CandidatePersonOption[],
  candidateKey: string,
  jobPostingId: string,
): string | null {
  const person = people.find((item) => item.key === candidateKey)
  const job = person?.jobs.find((item) => item.jobPostingId === jobPostingId)
  return job?.sourceValue ?? null
}

function formatInterviewDateTime(value: string | null): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  }).format(date)
}

export function InterviewSchedulingPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const jobFromUrl = searchParams.get('jobId')
  const applicationFromUrl = searchParams.get('applicationId')
  const [candidateFilter, setCandidateFilter] = useState('__all__')
  const [jobFilter, setJobFilter] = useState(jobFromUrl ?? '__all__')
  const [dateFilter, setDateFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('__all__')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<BackendInterview | null>(null)
  const [form, setForm] = useState<InterviewForm>(emptyForm)
  const [formError, setFormError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  /** Synchronous guard: `saving` state lags a fast double click (duplicate interview + emails). */
  const submittingRef = useRef(false)

  useEffect(() => {
    if (jobFromUrl) setJobFilter(jobFromUrl)
  }, [jobFromUrl])

  const list = useListInterviewsQuery({
    page: 1,
    limit: INTERVIEWS_PAGE_SIZE,
    ...(jobFilter !== '__all__' ? { jobPostingId: jobFilter } : {}),
    ...(candidateFilter !== '__all__' && !candidateFilter.startsWith('referral:')
      ? { candidateId: candidateFilter }
      : {}),
    ...(statusFilter !== '__all__' ? { status: statusFilter } : {}),
    ...(dateFilter ? { from: dateFilter, to: dateFilter } : {}),
  })
  const applicationsQuery = useListApplicationsQuery({
    page: 1,
    limit: 100,
    ...(jobFilter !== '__all__' ? { jobPostingId: jobFilter } : {}),
  })
  const referralsQuery = useListReferralsQuery({ page: 1, limit: 100 })
  const employeesQuery = useListEmployeesQuery({ skip: 0, take: EMPLOYEE_MAX_TAKE })
  const jobsQuery = useListJobsQuery({ page: 1, limit: JOBS_PAGE_SIZE, isActive: true })
  const [createInterview] = useCreateInterviewMutation()
  const [updateInterview] = useUpdateInterviewMutation()
  const [convertReferral] = useConvertReferralMutation()
  const [assignInterviewers] = useAssignInterviewersMutation()

  const filtered = list.data?.items ?? []
  const refresh = useSmoothRefresh({
    isFetching: list.isFetching && Boolean(list.data),
  })
  const activeJob = (jobsQuery.data?.items ?? []).find((j) => j.id === jobFilter)
  const referrals = referralsQuery.data?.items ?? []
  const applications = applicationsQuery.data?.items ?? []
  const activeEmployees = (employeesQuery.data?.items ?? []).filter(
    (employee) => employee.profile.employmentStatus === 'Active',
  )

  const candidatePeople = useMemo(
    () => buildCandidatePeople(applications, referrals, jobFilter),
    [applications, referrals, jobFilter],
  )

  const filterCandidateOptions = useMemo(
    () =>
      buildCandidatePeople(applications, referrals, '__all__').map((person) => ({
        id: person.key,
        name: person.name,
      })),
    [applications, referrals],
  )

  const selectedPerson = useMemo(
    () => candidatePeople.find((person) => person.key === form.candidateId) ?? null,
    [candidatePeople, form.candidateId],
  )

  const jobsForSelectedCandidate = selectedPerson?.jobs ?? []
  const jobSelectLocked = !editing && jobsForSelectedCandidate.length <= 1

  const openCreate = () => {
    const preferredPerson = applicationFromUrl
      ? candidatePeople.find((person) =>
          person.jobs.some((job) => job.sourceValue === `app:${applicationFromUrl}`),
        )
      : null
    const preferredJob =
      preferredPerson?.jobs.find((job) => job.sourceValue === `app:${applicationFromUrl}`) ??
      (preferredPerson?.jobs.length === 1 ? preferredPerson.jobs[0] : null)

    setEditing(null)
    setForm({
      ...emptyForm,
      candidateId: preferredPerson?.key ?? '',
      jobPostingId:
        preferredJob?.jobPostingId ??
        (jobFilter !== '__all__' ? jobFilter : ''),
    })
    setFormError(null)
    setNotice(null)
    setFormOpen(true)
  }

  const openEdit = (item: BackendInterview) => {
    setEditing(item)
    setForm(interviewToForm(item))
    setFormError(null)
    setFormOpen(true)
  }

  const saveInterview = async () => {
    if (
      !form.candidateId ||
      (!editing && !form.jobPostingId) ||
      !form.scheduledAt ||
      form.interviewerEmployeeIds.length === 0
    ) {
      setFormError('Candidate, job, at least one interviewer, and scheduled date/time are required.')
      return
    }
    const isOnline = form.mode === 'ONLINE'
    const startTime = new Date(form.scheduledAt)
    const endTime = form.endAt ? new Date(form.endAt) : new Date(startTime.getTime() + 60 * 60 * 1000)
    if (endTime.getTime() <= startTime.getTime()) {
      setFormError('End time must be after the start time.')
      return
    }
    const durationMinutes = Math.round((endTime.getTime() - startTime.getTime()) / 60000)
    if (!Number.isFinite(durationMinutes) || durationMinutes < 15 || durationMinutes > 480) {
      setFormError('Interview duration must be between 15 minutes and 8 hours.')
      return
    }
    if (isOnline && !/^https?:\/\//i.test(form.meetingLink.trim())) {
      setFormError('Enter a valid meeting URL for an online interview.')
      return
    }
    if (!isOnline && !form.location.trim()) {
      setFormError('Enter a location for an onsite interview.')
      return
    }
    if (submittingRef.current) return
    submittingRef.current = true
    setSaving(true)
    setFormError(null)
    try {
      if (editing) {
        const body = {
          scheduledAt: startTime.toISOString(),
          durationMinutes,
          mode: form.mode,
          ...(isOnline
            ? { meetingLink: form.meetingLink.trim(), location: null }
            : { location: form.location.trim(), meetingLink: null }),
          notes: form.notes.trim() ? form.notes.trim() : null,
        }
        const updated = await updateInterview({
          id: editing.id,
          body,
        }).unwrap()

        let interviewerNotice: string | undefined
        if (!sameIdSet(form.interviewerEmployeeIds, editing.interviewerIds)) {
          const interviewerResult = await assignInterviewers({
            id: editing.id,
            body: { employeeIds: form.interviewerEmployeeIds },
          }).unwrap()
          interviewerNotice = interviewerResult.responseMessage
        }

        setNotice(
          interviewerNotice ??
            updated.responseMessage ??
            'Interview updated.',
        )
      } else {
        if (!form.candidateId || !form.jobPostingId) {
          throw new Error('Select both a candidate and a job.')
        }
        const sourceValue = resolveSourceValue(candidatePeople, form.candidateId, form.jobPostingId)
        let applicationId: string | undefined
        if (!sourceValue) {
          throw new Error('Select a candidate and job that has an interview-ready application.')
        }
        if (sourceValue.startsWith('referral:')) {
          const converted = await convertReferral(sourceValue.slice('referral:'.length)).unwrap()
          applicationId = converted.applicationId
        } else if (sourceValue.startsWith('app:')) {
          applicationId = sourceValue.slice('app:'.length)
        }
        if (!applicationId) {
          throw new Error('Select a candidate from the dropdown who has an interview-ready application.')
        }
        const roundNumber = Number(form.round.match(/\d+/)?.[0] ?? 1)
        const created = await createInterview({
          applicationId,
          roundNumber,
          type: 'TECHNICAL',
          mode: form.mode,
          scheduledAt: startTime.toISOString(),
          durationMinutes,
          interviewerEmployeeIds: form.interviewerEmployeeIds,
          ...(isOnline
            ? { meetingLink: form.meetingLink.trim() }
            : { location: form.location.trim() }),
          ...(form.notes.trim() ? { notes: form.notes.trim() } : {}),
        }).unwrap()
        setNotice(created.responseMessage ?? 'Interview scheduled.')
      }
      setFormOpen(false)
      setForm(emptyForm)
      void list.refetch()
    } catch (error) {
      setFormError(getInterviewErrorMessage(error, 'Could not save interview.'))
    } finally {
      submittingRef.current = false
      setSaving(false)
    }
  }

  const renderBody = () => {
    if (list.isLoading) return <Skeleton className="h-48 w-full" />
    if (list.isError) {
      return (
        <div className="space-y-3 p-6">
          <p role="alert" className="text-sm text-red-600">
            {getApiErrorMessage(list.error, 'Could not load interviews.')}
          </p>
          <Button type="button" variant="outline" onClick={() => void list.refetch()}>
            Retry
          </Button>
        </div>
      )
    }
    if (filtered.length === 0) {
      return <p className="p-8 text-center text-sm text-slate-500">No interviews scheduled.</p>
    }
    return (
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Candidate</TableHead>
            <TableHead>Job</TableHead>
            <TableHead>Round</TableHead>
            <TableHead>Scheduled</TableHead>
            <TableHead>Interviewers</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filtered.map((row) => (
            <TableRow key={row.id}>
              <TableCell className="font-medium text-navy">
                {row.candidateName ?? row.candidateId}
              </TableCell>
              <TableCell>{row.jobTitle ?? row.jobPostingId}</TableCell>
              <TableCell>{row.round ?? '—'}</TableCell>
              <TableCell className="whitespace-nowrap">{formatInterviewDateTime(row.scheduledAt)}</TableCell>
              <TableCell className="max-w-[160px] text-sm text-text-secondary">
                {row.interviewerNames.join(', ') || '—'}
              </TableCell>
              <TableCell>{row.status ?? '—'}</TableCell>
              <TableCell className="text-right">
                <Feature name="recruitment.manage">
                  <Button type="button" size="sm" variant="ghost" onClick={() => openEdit(row)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                </Feature>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    )
  }

  return (
    <RecruitmentPageShell
      activeSection="Interview Scheduling"
      trailing={
        <div className="flex flex-wrap gap-2">
          <SmoothRefreshButton
            isRefreshing={refresh.isRefreshing}
            disabled={list.isLoading}
            onRefresh={() => void refresh.run(() => list.refetch())}
          />
          <Feature name="recruitment.manage">
            <Button type="button" className="gap-2" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Schedule Interview
            </Button>
          </Feature>
        </div>
      }
    >
      {jobFilter !== '__all__' && activeJob ? (
        <div className={`${RECRUITMENT_INFO_NOTE} flex flex-wrap items-center justify-between gap-2`}>
          <span>
            Filtered to <strong className="text-[#17213A]">{activeJob.title}</strong>.
          </span>
          <Button
            type="button"
            variant="link"
            className="h-auto p-0 text-[#0F766E]"
            onClick={() => {
              setJobFilter('__all__')
              setSearchParams({})
            }}
          >
            Clear job filter
          </Button>
        </div>
      ) : null}

      {notice ? (
        <div role="status" className={RECRUITMENT_INFO_NOTE}>
          {notice}
        </div>
      ) : null}

      <div className={RECRUITMENT_FILTER_BAR}>
        <Select value={jobFilter} onValueChange={setJobFilter}>
          <SelectTrigger className="w-full lg:w-56">
            <SelectValue placeholder="Job" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">All jobs</SelectItem>
            {(jobsQuery.data?.items ?? []).map((job) => (
              <SelectItem key={job.id} value={job.id}>
                {job.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={candidateFilter} onValueChange={setCandidateFilter}>
          <SelectTrigger className="w-full lg:w-52">
            <SelectValue placeholder="Candidate" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">All candidates</SelectItem>
            {filterCandidateOptions.map((candidate) => (
              <SelectItem key={candidate.id} value={candidate.id}>
                {candidate.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} />
        <Input
          placeholder="Status filter"
          value={statusFilter === '__all__' ? '' : statusFilter}
          onChange={(e) => setStatusFilter(e.target.value.trim() || '__all__')}
          className="lg:w-44"
        />
      </div>

      <SmoothRefreshFrame
        refreshing={refresh.isRefreshing}
        className="overflow-hidden rounded-2xl border border-border-soft bg-white shadow-sm"
      >
        {renderBody()}
      </SmoothRefreshFrame>

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-h-[90dvh] w-[calc(100vw-1.5rem)] max-w-2xl overflow-y-auto p-4 sm:p-6">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Interview' : 'Schedule Interview'}</DialogTitle>
            <DialogDescription>
              {editing
                ? 'Update interviewer, schedule, mode, and notes. Candidate, job, and round stay fixed for this interview.'
                : 'Select a candidate and job, then set interviewer, schedule, and meeting details.'}
            </DialogDescription>
          </DialogHeader>

          {formError ? (
            <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {formError}
            </p>
          ) : null}

          {editing ? (
            <div className="rounded-xl border border-[#E2E6EF] bg-[#FAFBFD] p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <p className="text-xs font-medium uppercase tracking-wide text-[#667085]">
                    Candidate
                  </p>
                  <p className="truncate text-base font-semibold text-[#17213A]">
                    {editing.candidateName?.trim() || editing.candidateId || '—'}
                  </p>
                  <p className="truncate text-sm text-[#667085]">
                    {editing.jobTitle?.trim() || editing.jobPostingId || '—'}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="secondary">{(editing.round ?? form.round) || 'Round'}</Badge>
                  <Badge variant="outline">{editing.status ?? form.status}</Badge>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="interview-candidate">Candidate</Label>
                <Select
                  value={form.candidateId || undefined}
                  onValueChange={(value) => {
                    const person = candidatePeople.find((item) => item.key === value)
                    const onlyJob = person?.jobs.length === 1 ? person.jobs[0] : null
                    setForm((current) => ({
                      ...current,
                      candidateId: value,
                      jobPostingId: onlyJob?.jobPostingId ?? '',
                    }))
                  }}
                >
                  <SelectTrigger id="interview-candidate">
                    <SelectValue placeholder="Select candidate" />
                  </SelectTrigger>
                  <SelectContent>
                    {candidatePeople.map((person) => (
                      <SelectItem key={person.key} value={person.key}>
                        {person.name}
                      </SelectItem>
                    ))}
                    {candidatePeople.length === 0 ? (
                      <SelectItem value="__no_candidates__" disabled>
                        No interview-ready candidates available
                      </SelectItem>
                    ) : null}
                  </SelectContent>
                </Select>
                {candidatePeople.length === 0 ? (
                  <p className="text-xs text-text-secondary">
                    Candidates appear here after they apply or are referred for a published job.
                  </p>
                ) : null}
              </div>
              <div className="space-y-2">
                <Label htmlFor="interview-job">Job</Label>
                <Select
                  value={form.jobPostingId || undefined}
                  disabled={!form.candidateId || jobSelectLocked}
                  onValueChange={(value) =>
                    setForm((current) => ({ ...current, jobPostingId: value }))
                  }
                >
                  <SelectTrigger id="interview-job">
                    <SelectValue
                      placeholder={
                        !form.candidateId
                          ? 'Select a candidate first'
                          : jobsForSelectedCandidate.length > 1
                            ? 'Select job'
                            : 'Job'
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {jobsForSelectedCandidate.map((job) => (
                      <SelectItem key={job.jobPostingId} value={job.jobPostingId}>
                        {job.jobTitle}
                      </SelectItem>
                    ))}
                    {form.candidateId && jobsForSelectedCandidate.length === 0 ? (
                      <SelectItem value="__no_jobs__" disabled>
                        No jobs available for this candidate
                      </SelectItem>
                    ) : null}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="interview-round">Round</Label>
                <Input
                  id="interview-round"
                  value={form.round}
                  onChange={(e) => setForm((f) => ({ ...f, round: e.target.value }))}
                  placeholder="Round 1"
                />
              </div>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label>Interviewers</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-auto min-h-10 w-full justify-between px-3 py-2 font-normal"
                  >
                    <span className="truncate text-left">
                      {employeesQuery.isLoading
                        ? 'Loading employees…'
                        : form.interviewerEmployeeIds.length === 0
                          ? 'Select one or more interviewers'
                          : activeEmployees
                              .filter((employee) =>
                                form.interviewerEmployeeIds.includes(employee.server.id),
                              )
                              .map(
                                (employee) =>
                                  `${employee.profile.firstName} ${employee.profile.lastName}`.trim(),
                              )
                              .join(', ')}
                    </span>
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-2" align="start">
                  <div className="max-h-56 space-y-1 overflow-y-auto">
                    {activeEmployees.map((employee) => {
                      const employeeId = employee.server.id
                      const checked = form.interviewerEmployeeIds.includes(employeeId)
                      const label =
                        `${employee.profile.firstName} ${employee.profile.lastName}`.trim()
                      return (
                        <label
                          key={employeeId}
                          className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-[#F7F8FC]"
                        >
                          <Checkbox
                            checked={checked}
                            onCheckedChange={(value) => {
                              setForm((current) => {
                                const selected = new Set(current.interviewerEmployeeIds)
                                if (value === true) selected.add(employeeId)
                                else selected.delete(employeeId)
                                return {
                                  ...current,
                                  interviewerEmployeeIds: [...selected],
                                }
                              })
                            }}
                          />
                          <span>{label}</span>
                        </label>
                      )
                    })}
                    {!employeesQuery.isLoading && activeEmployees.length === 0 ? (
                      <p className="px-2 py-1.5 text-sm text-[#667085]">
                        No active employees available
                      </p>
                    ) : null}
                  </div>
                </PopoverContent>
              </Popover>
              {editing && editing.interviewerNames.length > 0 ? (
                <p className="text-xs text-[#667085]">
                  Currently assigned: {editing.interviewerNames.join(', ')}
                </p>
              ) : null}
              {form.interviewerEmployeeIds.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {activeEmployees
                    .filter((employee) =>
                      form.interviewerEmployeeIds.includes(employee.server.id),
                    )
                    .map((employee) => (
                      <Badge key={employee.server.id} variant="secondary">
                        {`${employee.profile.firstName} ${employee.profile.lastName}`.trim()}
                      </Badge>
                    ))}
                </div>
              ) : null}
              {employeesQuery.isError ? (
                <p role="alert" className="text-xs text-red-600">
                  {getApiErrorMessage(
                    employeesQuery.error,
                    'Could not load employees for interviewer selection.',
                  )}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="interview-start">Start</Label>
              <Input
                id="interview-start"
                type="datetime-local"
                value={form.scheduledAt}
                onChange={(e) => {
                  const nextStart = e.target.value
                  setForm((current) => {
                    const startDate = new Date(nextStart)
                    const endDate = current.endAt ? new Date(current.endAt) : null
                    const shouldAutoEnd =
                      !current.endAt ||
                      (endDate !== null &&
                        !Number.isNaN(startDate.getTime()) &&
                        endDate.getTime() <= startDate.getTime())
                    return {
                      ...current,
                      scheduledAt: nextStart,
                      endAt: shouldAutoEnd
                        ? toDateTimeLocalValue(
                            new Date(startDate.getTime() + 60 * 60 * 1000).toISOString(),
                          )
                        : current.endAt,
                    }
                  })
                }}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="interview-end">End</Label>
              <Input
                id="interview-end"
                type="datetime-local"
                value={form.endAt}
                onChange={(e) => setForm((f) => ({ ...f, endAt: e.target.value }))}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="interview-mode">Mode</Label>
              <Select
                value={form.mode}
                onValueChange={(value) =>
                  setForm((current) => ({
                    ...current,
                    mode: value as InterviewModeOption,
                  }))
                }
              >
                <SelectTrigger id="interview-mode">
                  <SelectValue placeholder="Select mode" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ONLINE">Online</SelectItem>
                  <SelectItem value="ONSITE">Onsite</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              {form.mode === 'ONLINE' ? (
                <>
                  <Label htmlFor="interview-meeting-link">Meeting link</Label>
                  <Input
                    id="interview-meeting-link"
                    value={form.meetingLink}
                    onChange={(e) => setForm((f) => ({ ...f, meetingLink: e.target.value }))}
                    placeholder="https://meet.google.com/..."
                  />
                </>
              ) : (
                <>
                  <Label htmlFor="interview-location">Location</Label>
                  <Input
                    id="interview-location"
                    value={form.location}
                    onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                    placeholder="Office / meeting room"
                  />
                </>
              )}
            </div>

            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="interview-notes">Notes</Label>
              <Textarea
                id="interview-notes"
                value={form.notes}
                onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                placeholder="Optional notes for the interviewer or candidate"
                className="min-h-24"
              />
            </div>
          </div>

          <DialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Feature name="recruitment.manage">
              <Button type="button" onClick={() => void saveInterview()} disabled={saving}>
                {saving ? 'Saving…' : editing ? 'Save changes' : 'Schedule interview'}
              </Button>
            </Feature>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </RecruitmentPageShell>
  )
}

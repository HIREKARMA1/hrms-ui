import { ArrowLeft, Loader2 } from 'lucide-react'
import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { getApiErrorMessage } from '@/services/api/errors'
import { RecruitmentPageShell } from '../components'
import { useGetJobQuery } from '../api/jobsApi'
import { useCreateReferralMutation } from '../api/referralsApi'
import { recruitmentWorkspacePrefix } from '../utils/recruitmentRoutes'
import { formatEmploymentType, formatWorkMode } from '../utils/jobFormat'
import {
  mapReferralApiFieldErrors,
  normalizeReferralCandidateFields,
  validateCandidateName,
  validateCandidatePhone,
  validateReferralCandidateFields,
  type ReferralCandidateFieldErrors,
} from '../validation/referralFormValidation'

const MAX_RESUME_BYTES = 5 * 1024 * 1024

export function ReferCandidatePage() {
  const { jobId = '' } = useParams<{ jobId: string }>()
  const location = useLocation()
  const navigate = useNavigate()
  const prefix = recruitmentWorkspacePrefix(location.pathname)
  const job = useGetJobQuery(jobId, { skip: !jobId })
  const [createReferral, submission] = useCreateReferralMutation()
  const [candidateName, setCandidateName] = useState('')
  const [candidateEmail, setCandidateEmail] = useState('')
  const [candidatePhone, setCandidatePhone] = useState('')
  const [relationship, setRelationship] = useState('Friend')
  const [referenceEmail, setReferenceEmail] = useState('')
  const [locationValue, setLocationValue] = useState('')
  const [experienceYears, setExperienceYears] = useState('')
  const [currentCompany, setCurrentCompany] = useState('')
  const [currentDesignation, setCurrentDesignation] = useState('')
  const [resume, setResume] = useState<File | null>(null)
  const [fieldErrors, setFieldErrors] = useState<ReferralCandidateFieldErrors>({})
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const backPath = `/${prefix}/recruitment/jobs`

  const selectedJob = job.data

  const clearFieldError = (field: keyof ReferralCandidateFieldErrors) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setSuccess(null)

    const normalized = normalizeReferralCandidateFields({ candidateName, candidatePhone })
    const nextFieldErrors = validateReferralCandidateFields(normalized)
    setFieldErrors(nextFieldErrors)
    if (Object.keys(nextFieldErrors).length > 0) return

    if (!resume) {
      setError('Select a PDF or DOCX resume to continue.')
      return
    }
    const extension = resume.name.split('.').pop()?.toLowerCase()
    if (!['pdf', 'docx'].includes(extension ?? '')) {
      setError('Resume must be a PDF or DOCX file.')
      return
    }
    if (resume.size > MAX_RESUME_BYTES) {
      setError('Resume must be 5 MB or smaller.')
      return
    }

    // Re-validate immediately before building the API request.
    const preflight = validateReferralCandidateFields(normalized)
    if (Object.keys(preflight).length > 0) {
      setFieldErrors(preflight)
      return
    }

    try {
      await createReferral({
        jobPostingId: jobId,
        candidateName: normalized.candidateName,
        candidateEmail,
        candidatePhone: normalized.candidatePhone,
        relationship,
        referenceEmail,
        location: locationValue,
        experienceYears,
        currentCompany,
        currentDesignation,
        resume,
      }).unwrap()
      setSuccess('Referral submitted successfully.')
      setCandidateName('')
      setCandidateEmail('')
      setCandidatePhone('')
      setRelationship('Friend')
      setReferenceEmail('')
      setLocationValue('')
      setExperienceYears('')
      setCurrentCompany('')
      setCurrentDesignation('')
      setResume(null)
      setFieldErrors({})
      const input = document.getElementById('referral-resume') as HTMLInputElement | null
      if (input) input.value = ''
    } catch (submissionError) {
      const apiFieldErrors = mapReferralApiFieldErrors(submissionError)
      if (Object.keys(apiFieldErrors).length > 0) {
        setFieldErrors((prev) => ({ ...prev, ...apiFieldErrors }))
      }
      setError(getApiErrorMessage(submissionError, 'Could not submit this referral.'))
    }
  }

  return (
    <RecruitmentPageShell activeSection="Internal Jobs">
      <div className="mx-auto max-w-4xl space-y-5">
        <Button type="button" variant="ghost" asChild>
          <Link to={backPath}><ArrowLeft className="mr-2 h-4 w-4" /> Back to Internal Jobs</Link>
        </Button>
        <div>
          <h1 className="text-2xl font-semibold text-[#17213A]">Refer a Candidate</h1>
          <p className="mt-1 text-sm text-[#667085]">
            Share a candidate for an open internal role. The same candidate (name, email, or phone)
            cannot be referred more than once for this job.
          </p>
        </div>

        {job.isLoading ? (
          <div role="status" className="rounded-2xl border border-[#E2E6EF] bg-white p-6 text-sm text-[#667085]">Loading job details…</div>
        ) : job.isError || !selectedJob ? (
          <div role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-amber-900">{getApiErrorMessage(job.error, 'This job is unavailable for referrals.')}</div>
        ) : (
          <>
            <section className="rounded-2xl border border-[#E2E6EF] bg-white p-5">
              <h2 className="text-lg font-semibold text-[#17213A]">{selectedJob.title}</h2>
              <p className="mt-1 text-sm text-[#667085]">{selectedJob.department?.name ?? 'Department TBA'} · {selectedJob.location}</p>
              <p className="mt-2 text-sm text-[#667085]">{formatEmploymentType(selectedJob.employmentType)} · {formatWorkMode(selectedJob.workMode)}</p>
            </section>
            <form onSubmit={submit} noValidate className="space-y-5 rounded-2xl border border-[#E2E6EF] bg-white p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label="Candidate Name"
                  required
                  error={fieldErrors.candidateName}
                  errorId="referral-candidate-name-error"
                >
                  <Input
                    value={candidateName}
                    onChange={(e) => {
                      const value = e.target.value
                      setCandidateName(value)
                      if (fieldErrors.candidateName && validateCandidateName(value) === undefined) {
                        clearFieldError('candidateName')
                      }
                    }}
                    onBlur={() => {
                      const message = validateCandidateName(candidateName)
                      setFieldErrors((prev) => {
                        const next = { ...prev }
                        if (message) next.candidateName = message
                        else delete next.candidateName
                        return next
                      })
                    }}
                    maxLength={200}
                    autoComplete="name"
                    aria-invalid={Boolean(fieldErrors.candidateName)}
                    aria-describedby={fieldErrors.candidateName ? 'referral-candidate-name-error' : undefined}
                    className={cn(fieldErrors.candidateName && 'border-red-400 focus-visible:ring-red-200')}
                  />
                </Field>
                <Field label="Candidate Email" required>
                  <Input type="email" value={candidateEmail} onChange={(e) => setCandidateEmail(e.target.value)} required maxLength={254} autoComplete="email" />
                </Field>
                <Field
                  label="Candidate Phone"
                  required
                  error={fieldErrors.candidatePhone}
                  errorId="referral-candidate-phone-error"
                >
                  <Input
                    type="tel"
                    value={candidatePhone}
                    onChange={(e) => {
                      const value = e.target.value
                      setCandidatePhone(value)
                      if (fieldErrors.candidatePhone && validateCandidatePhone(value) === undefined) {
                        clearFieldError('candidatePhone')
                      }
                    }}
                    onBlur={() => {
                      const message = validateCandidatePhone(candidatePhone)
                      setFieldErrors((prev) => {
                        const next = { ...prev }
                        if (message) next.candidatePhone = message
                        else delete next.candidatePhone
                        return next
                      })
                    }}
                    maxLength={30}
                    autoComplete="tel"
                    aria-invalid={Boolean(fieldErrors.candidatePhone)}
                    aria-describedby={fieldErrors.candidatePhone ? 'referral-candidate-phone-error' : undefined}
                    className={cn(fieldErrors.candidatePhone && 'border-red-400 focus-visible:ring-red-200')}
                  />
                </Field>
                <Field label="Location"><Input value={locationValue} onChange={(e) => setLocationValue(e.target.value)} maxLength={200} /></Field>
                <Field label="Experience (years)"><Input type="number" min="0" max="50" step="0.1" value={experienceYears} onChange={(e) => setExperienceYears(e.target.value)} /></Field>
                <Field label="Current Company"><Input value={currentCompany} onChange={(e) => setCurrentCompany(e.target.value)} maxLength={200} /></Field>
                <Field label="Current Designation"><Input value={currentDesignation} onChange={(e) => setCurrentDesignation(e.target.value)} maxLength={200} /></Field>
                <Field label="Relation with Candidate" required>
                  <select className="h-10 w-full rounded-xl border border-[#E2E6EF] bg-white px-3 text-sm" value={relationship} onChange={(e) => setRelationship(e.target.value)} required>
                    {['Friend', 'Family', 'Former colleague', 'Current colleague', 'Professional contact', 'Other'].map((value) => <option key={value}>{value}</option>)}
                  </select>
                </Field>
                <Field label="Reference Email ID"><Input type="email" value={referenceEmail} onChange={(e) => setReferenceEmail(e.target.value)} maxLength={254} /></Field>
                <Field label="Resume" required>
                  <Input id="referral-resume" type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" required onChange={(e) => setResume(e.target.files?.[0] ?? null)} />
                  <span className="text-xs text-[#667085]">PDF or DOCX, up to 5 MB.</span>
                </Field>
              </div>
              {error ? <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}
              {success ? <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{success}</p> : null}
              <div className="flex justify-end gap-3 border-t border-[#E2E6EF] pt-5">
                <Button type="button" variant="outline" disabled={submission.isLoading} onClick={() => navigate(backPath)}>Cancel</Button>
                <Button type="submit" className="bg-[#0F766E] hover:bg-[#0D9488]" disabled={submission.isLoading}>
                  {submission.isLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Submitting…</> : 'Submit Referral'}
                </Button>
              </div>
            </form>
          </>
        )}
      </div>
    </RecruitmentPageShell>
  )
}

function Field({
  label,
  required,
  error,
  errorId,
  children,
}: {
  label: string
  required?: boolean
  error?: string
  errorId?: string
  children: ReactNode
}) {
  return (
    <label className="flex min-w-0 flex-col gap-2 text-sm font-medium text-[#17213A]">
      {label}
      {required ? <span className="sr-only"> required</span> : null}
      {children}
      {error ? (
        <p id={errorId} role="alert" className="text-xs font-normal text-red-500">
          {error}
        </p>
      ) : null}
    </label>
  )
}

import { useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { getApiErrorMessage } from '@/services/api/errors'

import { useGetJobQuery } from '../api/jobsApi'
import { RecruitmentPageShell } from '../components/RecruitmentPageShell'
import { formatEmploymentType } from '../utils/jobFormat'

const MAX_RESUME_SIZE = 5 * 1024 * 1024
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const RELATION_OPTIONS = [
  'Friend',
  'Former Colleague',
  'Current Colleague',
  'Family Member',
  'Professional Contact',
  'Other',
]

type ReferralErrors = Partial<Record<'relation' | 'email' | 'resume', string>>

export function EmployeeCandidateReferralPage() {
  const { jobId } = useParams<{ jobId: string }>()
  const navigate = useNavigate()
  const jobQuery = useGetJobQuery(jobId ?? '', { skip: !jobId })
  const [relation, setRelation] = useState('')
  const [email, setEmail] = useState('')
  const [resume, setResume] = useState<File | null>(null)
  const [errors, setErrors] = useState<ReferralErrors>({})
  const [apiUnavailable, setApiUnavailable] = useState(false)

  const validateResume = (file: File | null): string | undefined => {
    if (!file) return 'Upload a resume.'
    const extension = file.name.split('.').pop()?.toLowerCase()
    if (extension !== 'pdf' && extension !== 'docx') {
      return 'Choose a PDF or DOCX file.'
    }
    if (file.size > MAX_RESUME_SIZE) return 'Resume must be 5 MB or smaller.'
    return undefined
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors: ReferralErrors = {}
    if (!relation) nextErrors.relation = 'Select the candidate’s relation to you.'
    if (email.trim() && !EMAIL_PATTERN.test(email.trim())) {
      nextErrors.email = 'Enter a valid email address.'
    }
    const resumeError = validateResume(resume)
    if (resumeError) nextErrors.resume = resumeError
    setErrors(nextErrors)
    setApiUnavailable(false)
    if (Object.keys(nextErrors).length) return

    // The production OpenAPI does not define a referral operation. Do not send
    // this form to candidate/application endpoints with an incompatible DTO.
    setApiUnavailable(true)
  }

  const job = jobQuery.data

  return (
    <RecruitmentPageShell activeSection="Internal Jobs">
      <div className="mx-auto w-full max-w-3xl space-y-6">
        <header>
          <h1 className="text-2xl font-bold text-[#17213A]">Refer a Candidate</h1>
          <p className="mt-1 text-sm text-[#667085]">
            Recommend a candidate for this internal job opportunity.
          </p>
        </header>

        <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Referral submission is not available yet. The production API does not provide a candidate referral endpoint, so this form will not send candidate data.
        </p>

        <section className="rounded-2xl border border-[#E2E6EF] bg-white p-5" aria-label="Job summary">
          <h2 className="mb-3 text-sm font-semibold text-[#17213A]">Job summary</h2>
          {jobQuery.isLoading ? (
            <div className="space-y-2"><Skeleton className="h-5 w-1/2" /><Skeleton className="h-4 w-2/3" /></div>
          ) : jobQuery.isError ? (
            <p role="alert" className="text-sm text-red-700">
              {getApiErrorMessage(jobQuery.error, 'Could not load this job.')}
            </p>
          ) : job ? (
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div><dt className="text-xs text-[#667085]">Job title</dt><dd className="font-medium text-[#17213A]">{job.title}</dd></div>
              <div><dt className="text-xs text-[#667085]">Department</dt><dd>{job.department?.name ?? '—'}</dd></div>
              <div><dt className="text-xs text-[#667085]">Location</dt><dd>{job.location}</dd></div>
              <div><dt className="text-xs text-[#667085]">Employment type</dt><dd>{formatEmploymentType(job.employmentType)}</dd></div>
            </dl>
          ) : (
            <p role="alert" className="text-sm text-red-700">Job not found.</p>
          )}
        </section>

        <form onSubmit={handleSubmit} noValidate className="space-y-5 rounded-2xl border border-[#E2E6EF] bg-white p-5 sm:p-6">
          <div>
            <label htmlFor="candidate-relation" className="mb-1.5 block text-sm font-medium text-[#17213A]">
              Relation with Candidate <span className="text-red-600">*</span>
            </label>
            <select
              id="candidate-relation"
              required
              value={relation}
              onChange={(event) => { setRelation(event.target.value); setErrors((current) => ({ ...current, relation: undefined })) }}
              aria-invalid={Boolean(errors.relation)}
              aria-describedby={errors.relation ? 'candidate-relation-error' : undefined}
              className="w-full rounded-xl border border-[#E2E6EF] bg-white px-3 py-2.5 text-sm text-[#17213A] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#0F766E]"
            >
              <option value="">Select relation</option>
              {RELATION_OPTIONS.map((option) => <option key={option} value={option}>{option}</option>)}
            </select>
            {errors.relation ? <p id="candidate-relation-error" className="mt-1 text-sm text-red-700">{errors.relation}</p> : null}
          </div>

          <div>
            <label htmlFor="candidate-email" className="mb-1.5 block text-sm font-medium text-[#17213A]">Reference Email ID</label>
            <input
              id="candidate-email"
              type="email"
              value={email}
              onChange={(event) => { setEmail(event.target.value); setErrors((current) => ({ ...current, email: undefined })) }}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'candidate-email-error' : undefined}
              autoComplete="email"
              className="w-full rounded-xl border border-[#E2E6EF] px-3 py-2.5 text-sm text-[#17213A] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#0F766E]"
            />
            {errors.email ? <p id="candidate-email-error" className="mt-1 text-sm text-red-700">{errors.email}</p> : null}
          </div>

          <div>
            <label htmlFor="candidate-resume" className="mb-1.5 block text-sm font-medium text-[#17213A]">
              Resume <span className="text-red-600">*</span>
            </label>
            <input
              id="candidate-resume"
              type="file"
              required
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={(event) => {
                const file = event.target.files?.[0] ?? null
                setResume(file)
                setErrors((current) => ({ ...current, resume: validateResume(file) }))
              }}
              aria-invalid={Boolean(errors.resume)}
              aria-describedby={errors.resume ? 'candidate-resume-error' : 'candidate-resume-help'}
              className="block w-full rounded-xl border border-[#E2E6EF] px-3 py-2 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-[#CCFBF1] file:px-3 file:py-1.5 file:font-medium file:text-[#0F766E]"
            />
            {resume ? <p className="mt-1 text-sm text-[#667085]">Selected: {resume.name}</p> : null}
            {errors.resume ? <p id="candidate-resume-error" className="mt-1 text-sm text-red-700">{errors.resume}</p> : <p id="candidate-resume-help" className="mt-1 text-xs text-[#667085]">PDF or DOCX, up to 5 MB.</p>}
          </div>

          {apiUnavailable ? (
            <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              Referral submission is not available yet. The production API does not provide a candidate referral endpoint, so no candidate data was sent.
            </p>
          ) : null}

          <div className="flex flex-wrap justify-end gap-2 border-t border-[#E2E6EF] pt-4">
            <Button type="button" variant="outline" onClick={() => navigate('/employee/recruitment/jobs')}>
              Cancel
            </Button>
            <Button type="submit" className="bg-[#0F766E] hover:bg-[#115E59]">
              Submit Referral
            </Button>
          </div>
        </form>
      </div>
    </RecruitmentPageShell>
  )
}

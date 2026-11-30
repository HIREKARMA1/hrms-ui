import { baseApi } from '@/services/api/baseApi'

export interface CreateReferralRequest {
  jobPostingId: string
  candidateName: string
  candidateEmail: string
  candidatePhone: string
  relationship: string
  referenceEmail?: string
  location?: string
  experienceYears?: string
  currentCompany?: string
  currentDesignation?: string
  resume: File
}

function toFormData(request: CreateReferralRequest): FormData {
  const form = new FormData()
  form.append('jobPostingId', request.jobPostingId)
  form.append('candidateName', request.candidateName)
  form.append('candidateEmail', request.candidateEmail)
  form.append('candidatePhone', request.candidatePhone)
  form.append('relationship', request.relationship)
  for (const key of [
    'referenceEmail',
    'location',
    'experienceYears',
    'currentCompany',
    'currentDesignation',
  ] as const) {
    const value = request[key]
    if (value?.trim()) form.append(key, value.trim())
  }
  form.append('resume', request.resume)
  return form
}

export const referralsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    createReferral: build.mutation<unknown, CreateReferralRequest>({
      query: (request) => ({
        url: '/recruitment/referrals',
        method: 'POST',
        body: toFormData(request),
      }),
    }),
  }),
})

export const { useCreateReferralMutation } = referralsApi

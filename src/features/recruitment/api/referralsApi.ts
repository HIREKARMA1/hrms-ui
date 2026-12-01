import { baseApi } from '@/services/api/baseApi'
import type { FetchArgs } from '@reduxjs/toolkit/query'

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

export interface ReferralRecord {
  id: string
  jobPosting: { id: string; title: string }
  employee: { id: string; firstName: string; lastName: string; employeeCode: string }
  candidateName: string
  candidateEmail: string
  candidatePhone: string
  relationship: string
  referenceEmail: string | null
  location: string | null
  experienceYears: string | null
  currentCompany: string | null
  currentDesignation: string | null
  resume: { originalName: string; mimeType: string; sizeBytes: number }
  status: 'NEW' | 'UNDER_REVIEW' | 'CONVERTED' | 'REJECTED'
  createdAt: string
  updatedAt: string
}

export interface ReferralsPage {
  items: ReferralRecord[]
  pagination: { page: number; limit: number; total: number; totalPages: number }
}

export interface ReferralConversionResult {
  referralId: string
  candidateId: string
  candidateName: string
  applicationId: string
  jobPostingId: string
  status: string
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null
}

function normalizeReferralsPage(response: unknown): ReferralsPage {
  const root = asRecord(response)
  const data = asRecord(root?.data)
  const pagination = asRecord(data?.pagination)
  const items = Array.isArray(data?.items) ? data.items as ReferralRecord[] : []
  return {
    items,
    pagination: {
      page: Number(pagination?.page) || 1,
      limit: Number(pagination?.limit) || 20,
      total: Number(pagination?.total) || items.length,
      totalPages: Number(pagination?.totalPages) || 0,
    },
  }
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
    listReferrals: build.query<ReferralsPage, { page?: number; limit?: number }>({
      query: ({ page = 1, limit = 50 }) => ({
        url: '/recruitment/referrals',
        params: { page, limit },
      }),
      transformResponse: normalizeReferralsPage,
      providesTags: [{ type: 'RecruitmentReferral', id: 'LIST' }],
    }),
    createReferral: build.mutation<unknown, CreateReferralRequest>({
      query: (request) => ({
        url: '/recruitment/referrals',
        method: 'POST',
        body: toFormData(request),
      }),
    }),
    convertReferral: build.mutation<ReferralConversionResult, string>({
      query: (id) => ({
        url: `/recruitment/referrals/${encodeURIComponent(id)}/convert`,
        method: 'POST',
      }),
      transformResponse: (response: unknown) => {
        const root = asRecord(response)
        const data = asRecord(root?.data)
        if (!data || typeof data.applicationId !== 'string' || typeof data.candidateId !== 'string') {
          throw new Error('Invalid referral conversion response from server.')
        }
        return data as unknown as ReferralConversionResult
      },
      invalidatesTags: [
        { type: 'RecruitmentCandidate', id: 'LIST' },
        { type: 'RecruitmentApplication', id: 'LIST' },
        { type: 'RecruitmentInterview', id: 'LIST' },
        { type: 'RecruitmentReferral', id: 'LIST' },
      ],
    }),
    downloadReferralResume: build.mutation<Blob, string>({
      query: (id): FetchArgs => ({
        url: `/recruitment/referrals/${encodeURIComponent(id)}/resume`,
        responseHandler: (response) => response.blob(),
      }),
    }),
  }),
})

export const {
  useCreateReferralMutation,
  useConvertReferralMutation,
  useListReferralsQuery,
  useDownloadReferralResumeMutation,
} = referralsApi

/** Interview types for `/recruitment/interviews`. */

export type InterviewRecommendation = 'PASS' | 'FAIL' | 'HOLD'

export type BackendInterview = {
  id: string
  applicationId: string | null
  candidateId: string | null
  jobPostingId: string | null
  candidateName: string | null
  jobTitle: string | null
  round: string | null
  scheduledAt: string | null
  endAt: string | null
  location: string | null
  meetingLink: string | null
  status: string | null
  interviewerIds: string[]
  interviewerNames: string[]
  notes: string | null
  createdAt: string | null
  updatedAt: string | null
  responseMessage?: string
}

export type InterviewsPagination = {
  page: number
  limit: number
  total: number
  totalPages: number
}

export type InterviewsPage = {
  items: BackendInterview[]
  pagination: InterviewsPagination
}

export type ListInterviewsArgs = {
  page?: number
  limit?: number
  search?: string
  candidateId?: string
  jobPostingId?: string
  applicationId?: string
  status?: string
  from?: string
  to?: string
}

export type CreateInterviewBody = {
  applicationId: string
  roundNumber?: number
  type?: 'HR' | 'TECHNICAL' | 'MANAGERIAL' | 'CULTURAL_FIT' | 'OTHER'
  mode: 'ONLINE' | 'ONSITE'
  scheduledAt: string
  durationMinutes?: number
  location?: string
  meetingLink?: string
  notes?: string
  interviewerEmployeeIds?: string[]
}

export type UpdateInterviewBody = {
  type?: 'HR' | 'TECHNICAL' | 'MANAGERIAL' | 'CULTURAL_FIT' | 'OTHER'
  mode?: 'ONLINE' | 'ONSITE'
  scheduledAt?: string
  durationMinutes?: number
  location?: string | null
  meetingLink?: string | null
  status?: 'COMPLETED' | 'CANCELLED' | 'RESCHEDULED'
  notes?: string | null
  reason?: string
}

export type AssignInterviewersBody = {
  employeeIds: string[]
}

export type InterviewFeedbackItem = {
  id: string | null
  interviewId: string | null
  interviewerId: string | null
  interviewerName: string | null
  recommendation: InterviewRecommendation | null
  comments: string | null
  technicalRating: number | null
  communicationRating: number | null
  createdAt: string | null
  /** Envelope `message` from POST /recruitment/interviews/:id/feedback. */
  responseMessage?: string
}

export type CreateInterviewFeedbackBody = {
  recommendation: InterviewRecommendation
  overallRating: number
  strengths: string
  weaknesses: string
  comments?: string
  technicalRating?: number
  communicationRating?: number
  problemSolvingRating?: number
}

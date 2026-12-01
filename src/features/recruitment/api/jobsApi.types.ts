/**
 * Job posting types aligned with production OpenAPI
 * (`/api/v1/recruitment/jobs` request DTOs + documented list/detail behaviour).
 * Response field names beyond the DTOs are normalized defensively.
 */

export type JobEmploymentType =
  | 'FULL_TIME'
  | 'PART_TIME'
  | 'CONTRACT'
  | 'INTERN'
  | 'TEMPORARY'

export type JobWorkMode = 'ONSITE' | 'REMOTE' | 'HYBRID'

export type JobPostingStatus = 'DRAFT' | 'PUBLISHED' | 'CLOSED' | 'CANCELLED'

export type JobSortBy =
  | 'createdAt'
  | 'updatedAt'
  | 'title'
  | 'applicationDeadline'
  | 'status'
  | 'openings'

export type JobSortOrder = 'asc' | 'desc'

export type BackendJobDepartment = {
  id: string
  name: string
}

export type BackendJobHistoryEntry = {
  id?: string
  action?: string
  createdAt?: string
  note?: string | null
}

/**
 * Production OpenAPI CreateJobDto / UpdateJobDto do not document
 * `referenceName` or `referenceEmail`. Fields are optional on the client so
 * values can be sent and echoed if the API starts accepting them; until then
 * persistence is a backend contract gap.
 */
export type BackendJob = {
  id: string
  title: string
  departmentId: string | null
  department: BackendJobDepartment | null
  employmentType: JobEmploymentType
  location: string
  workMode: JobWorkMode
  openings: number
  minExperienceYears: number | null
  maxExperienceYears: number | null
  salaryMin: number | null
  salaryMax: number | null
  salaryCurrency: string | null
  description: string
  requirements: string | null
  skills: string[]
  applicationDeadline: string | null
  /** Internal referrer name — not in production OpenAPI job DTOs. */
  referenceName: string | null
  /** Internal referrer email — not in production OpenAPI job DTOs. */
  referenceEmail: string | null
  status: JobPostingStatus
  isActive: boolean
  applicationCount: number
  createdAt: string | null
  updatedAt: string | null
  history: BackendJobHistoryEntry[]
}

/** Safe public projection returned by GET /recruitment/public/jobs/:jobPostingId. */
export type PublicJobDetails = Pick<
  BackendJob,
  | 'id'
  | 'title'
  | 'employmentType'
  | 'location'
  | 'workMode'
  | 'openings'
  | 'minExperienceYears'
  | 'maxExperienceYears'
  | 'salaryMin'
  | 'salaryMax'
  | 'salaryCurrency'
  | 'description'
  | 'requirements'
  | 'skills'
  | 'applicationDeadline'
> & { department: string | null }

export type JobsPagination = {
  page: number
  limit: number
  total: number
  totalPages: number
}

export type JobsPage = {
  items: BackendJob[]
  pagination: JobsPagination
}

export type ListJobsArgs = {
  page?: number
  limit?: number
  search?: string
  status?: JobPostingStatus
  departmentId?: string
  employmentType?: JobEmploymentType
  workMode?: JobWorkMode
  isActive?: boolean
  sortBy?: JobSortBy
  sortOrder?: JobSortOrder
}

/** POST /recruitment/jobs */
export type CreateJobBody = {
  title: string
  employmentType: JobEmploymentType
  location: string
  workMode: JobWorkMode
  description: string
  departmentId?: string
  openings?: number
  minExperienceYears?: number
  maxExperienceYears?: number
  salaryMin?: number
  salaryMax?: number
  salaryCurrency?: string
  requirements?: string
  skills?: string[]
  applicationDeadline?: string
  status?: JobPostingStatus
  /** Sent for internal workflow; not documented on production CreateJobDto. */
  referenceName?: string
  /** Sent for internal workflow; not documented on production CreateJobDto. */
  referenceEmail?: string
}

/** PATCH /recruitment/jobs/:id — description is excluded (use description endpoint). */
export type UpdateJobBody = {
  title?: string
  departmentId?: string | null
  employmentType?: JobEmploymentType
  location?: string
  workMode?: JobWorkMode
  openings?: number
  minExperienceYears?: number | null
  maxExperienceYears?: number | null
  salaryMin?: number | null
  salaryMax?: number | null
  salaryCurrency?: string
  requirements?: string | null
  skills?: string[]
  applicationDeadline?: string | null
  status?: JobPostingStatus
  /** Sent for internal workflow; not documented on production UpdateJobDto. */
  referenceName?: string
  /** Sent for internal workflow; not documented on production UpdateJobDto. */
  referenceEmail?: string
}

/** PATCH /recruitment/jobs/:id/description */
export type UpdateJobDescriptionBody = {
  description: string
}

export type SalesLeadStatus =
  | 'NEW'
  | 'NOT_INTERESTED'
  | 'DOES_NOT_EXIST'
  | 'RNR'
  | 'SWITCH_OFF'
  | 'DISCUSS_WITH_PARENTS'
  | 'DISCONNECT_CALL'
  | 'REPEATED_LEAD'
  | 'INTERESTED'
  | 'MONEY_RECEIVED'
  | 'CALL_WAITING'
  | 'FORWARD_TO_VOICE_MAIL'
  | 'DIRECT_NEEDED_PLACEMENT'
  | 'BUSY'
  | 'DETAILS_SENT'
  | 'ALREADY_IN_COMPANY'
  | 'ALREADY_IN_COURSE'
  | 'BUSY_OUTSIDE'
  | 'OUT_OF_NETWORK_COVERAGE'
  | 'CALL_NOT_CONNECTED'
  | 'NO_INCOMING'
  | 'FOLLOW_UP'

export type SalesLeadSource = 'MANUAL' | 'BULK_UPLOAD'

export type SalesLeadActivityType =
  | 'CREATED'
  | 'UPDATED'
  | 'ASSIGNED'
  | 'REASSIGNED'
  | 'UNASSIGNED'
  | 'STATUS_CHANGED'
  | 'NOTE_ADDED'
  | 'FOLLOW_UP_SCHEDULED'

export type SalesLeadScopeKind = 'all' | 'department' | 'assigned'

export type EmployeeBrief = {
  id: string
  employeeCode: string
  name: string
  designation: string
  departmentId: string | null
}

export type UserBrief = { id: string; email: string; name: string }

export type DepartmentBrief = { id: string; code?: string; name: string }

export type SalesLeadFields = {
  fullName: string
  email: string | null
  phone: string | null
  college: string | null
  degree: string | null
  passoutYear: number | null
  interestedRoles: string | null
  resumeUrl: string | null
  jobSearchSince: string | null
  preferredLocation: string | null
  interviewsAttended: string | null
  callResponse: string | null
  callsMadeBy: string | null
  additionalRemarks: string | null
}

export type SalesLead = SalesLeadFields & {
  id: string
  status: SalesLeadStatus
  source: SalesLeadSource
  nextFollowUpAt: string | null
  lastActivityAt: string | null
  convertedAt: string | null
  assignedAt: string | null
  uploadBatchId: string | null
  department: DepartmentBrief | null
  assignedEmployee: EmployeeBrief | null
  assignedBy: UserBrief | null
  createdBy: UserBrief
  createdAt: string
  updatedAt: string
}

export type SalesLeadAssignmentEntry = {
  id: string
  fromEmployee: EmployeeBrief | null
  toEmployee: EmployeeBrief | null
  assignedBy: UserBrief
  note: string | null
  createdAt: string
}

export type SalesLeadActivity = {
  id: string
  type: SalesLeadActivityType
  fromStatus: SalesLeadStatus | null
  toStatus: SalesLeadStatus | null
  note: string | null
  followUpAt: string | null
  metadata: Record<string, unknown> | null
  actor: UserBrief
  createdAt: string
}

export type SalesLeadDetail = SalesLead & {
  uploadBatch: { id: string; fileName: string; createdAt: string } | null
  assignments: SalesLeadAssignmentEntry[]
  activities: SalesLeadActivity[]
}

export type SalesLeadsPage = {
  items: SalesLead[]
  pagination: { page: number; limit: number; total: number; totalPages: number }
}

export type SalesLeadFollowUpFilter = 'overdue' | 'today' | 'upcoming' | 'none'
export type SalesLeadSort = 'newest' | 'oldest' | 'followUp' | 'name' | 'lastActivity'

export type ListSalesLeadsArgs = {
  page?: number
  limit?: number
  search?: string
  status?: SalesLeadStatus
  departmentId?: string
  assignedEmployeeId?: string
  assignment?: 'assigned' | 'unassigned'
  source?: SalesLeadSource
  followUp?: SalesLeadFollowUpFilter
  uploadBatchId?: string
  openOnly?: boolean
  sort?: SalesLeadSort
}

export type SalesLeadMeta = {
  scope: SalesLeadScopeKind
  employeeId: string | null
  departmentId: string | null
  departments: DepartmentBrief[]
  statuses: SalesLeadStatus[]
  capabilities: {
    create: boolean
    bulkUpload: boolean
    assign: boolean
    work: boolean
    update: boolean
    delete: boolean
    reports: boolean
    viewAll: boolean
    viewAssigned: boolean
  }
}

export type SalesLeadAssignee = {
  id: string
  employeeCode: string
  name: string
  designation: string
  role: string
  department: { id: string; name: string } | null
  openLeads: number
  totalLeads: number
}

export type SalesLeadInput = {
  fullName: string
  email?: string | null
  phone?: string | null
  college?: string | null
  degree?: string | null
  passoutYear?: number | string | null
  interestedRoles?: string | null
  resumeUrl?: string | null
  jobSearchSince?: string | null
  preferredLocation?: string | null
  interviewsAttended?: string | null
  callResponse?: string | null
  callsMadeBy?: string | null
  additionalRemarks?: string | null
  departmentId?: string | null
  assignedEmployeeId?: string
}

export type SalesLeadDuplicate = {
  id: string
  fullName: string
  email: string | null
  phone: string | null
  status: SalesLeadStatus
  departmentName: string | null
  assignedEmployeeName: string | null
  matchReasons: Array<'email' | 'phone'>
}

export type LogInteractionBody = {
  status?: SalesLeadStatus
  callResponse?: string
  note?: string
  nextFollowUpAt?: string | null
}

export type AssignResult = { changed: number; unchanged: number }

export type UploadRowResult = {
  rowNumber: number
  status: 'valid' | 'duplicate' | 'error'
  data: Partial<SalesLeadFields>
  errors: string[]
  warnings: string[]
  duplicate?: {
    kind: 'file' | 'existing'
    rowNumber?: number
    leadId?: string
    fullName?: string
    departmentName?: string | null
    assignedEmployeeName?: string | null
    matchReasons: Array<'email' | 'phone'>
  }
}

export type UploadSummary = {
  totalRows: number
  valid: number
  duplicates: number
  errors: number
  withWarnings: number
}

export type UploadPreview = {
  fileName: string
  headerRowNumber: number
  columns: Array<{ header: string; field: keyof SalesLeadFields | null }>
  missingColumns: string[]
  rows: UploadRowResult[]
  summary: UploadSummary
}

export type UploadCommitResult = {
  batchId: string
  created: number
  summary: UploadSummary
  report: UploadRowResult[]
}

export type UploadBatch = {
  id: string
  fileName: string
  totalRows: number
  createdCount: number
  duplicateCount: number
  errorCount: number
  createdAt: string
  department: { id: string; name: string } | null
  uploadedBy: UserBrief
}

export type UploadBatchDetail = UploadBatch & {
  errorReport: Array<{
    rowNumber: number
    status: UploadRowResult['status']
    fullName: string | null
    email: string | null
    phone: string | null
    errors: string[]
    warnings: string[]
    duplicate?: UploadRowResult['duplicate'] | null
  }>
}

export type StatusCounts = Record<SalesLeadStatus, number>

export type SalesLeadEmployeeRow = {
  employee: {
    id: string
    employeeCode: string
    name: string
    designation: string
    role: string
    department: { id: string; name: string } | null
  }
  total: number
  open: number
  byStatus: StatusCounts
  converted: number
  lost: number
  conversionRate: number
  followUpsToday: number
  followUpsOverdue: number
  activitiesInRange: number
  conversionsInRange: number
  lastActivityAt: string | null
}

export type SalesLeadDepartmentRow = {
  department: { id: string; name: string; code?: string } | null
  total: number
  assigned: number
  unassigned: number
  byStatus: StatusCounts
  converted: number
  lost: number
  conversionRate: number
}

export type SalesLeadDashboard = {
  scope: SalesLeadScopeKind
  departmentId: string | null
  range: { fromDate: string; toDate: string; timeZone: string }
  totals: {
    total: number
    assigned: number
    unassigned: number
    unassignedByStatus: StatusCounts
    open: number
    byStatus: StatusCounts
    conversionRate: number
    followUpsToday: number
    followUpsOverdue: number
    followUpsUpcoming: number
    createdInRange: number
    convertedInRange: number
    activitiesInRange: number
  }
  employees: SalesLeadEmployeeRow[]
  departments: SalesLeadDepartmentRow[]
  trend: Array<{ date: string; created: number; activities: number; converted: number }>
  recentActivities: Array<{
    id: string
    type: SalesLeadActivityType
    fromStatus: SalesLeadStatus | null
    toStatus: SalesLeadStatus | null
    note: string | null
    followUpAt: string | null
    createdAt: string
    actor: UserBrief
    lead: { id: string; fullName: string }
  }>
  followUpQueue: SalesLead[]
}

export type DashboardArgs = { departmentId?: string; fromDate?: string; toDate?: string }

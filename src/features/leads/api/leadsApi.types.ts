/**
 * Lead API contracts aligned with hrms-server
 * (`src/leads/dto/lead.schema.ts`, leads.mapper.ts, leads.controller.ts).
 */

export type BackendLeadStatus =
  | 'NEW'
  | 'CONTACTED'
  | 'QUALIFIED'
  | 'PROPOSAL'
  | 'NEGOTIATION'
  | 'WON'
  | 'LOST'

export type BackendLeadPriority = 'LOW' | 'MEDIUM' | 'HIGH'

export type BackendLeadSheetSource = 'MANUAL' | 'BULK' | 'LEADS' | 'PS'

export type BackendLeadUserBrief = {
  id: string
  email: string
}

export type BackendLeadEmployeeBrief = {
  id: string
  employeeCode: string
  firstName: string
  lastName: string
}

export type BackendLeadSourceBrief = {
  id: string
  code: string
  name: string
  isActive: boolean
}

export type BackendLeadCategoryBrief = {
  id: string
  code: string
  name: string
  isActive: boolean
}

export type BackendLeadCallStatusBrief = {
  id: string
  code: string
  name: string
  isActive: boolean
  sortOrder: number
}

export type BackendLeadNote = {
  id: string
  body: string
  createdAt: string
  createdByUser: BackendLeadUserBrief
}

export type BackendLead = {
  id: string
  fullName: string
  email: string
  phone: string
  companyName: string | null
  position: string | null
  vacancy: string | null
  remarks: string | null
  leadDate: string | null
  callbackDate?: string | null
  status: BackendLeadStatus
  priority: BackendLeadPriority
  estimatedValue: string | null
  attachmentUrl: string | null
  sheetSource: BackendLeadSheetSource
  externalSheetKey: string | null
  source: BackendLeadSourceBrief
  category: BackendLeadCategoryBrief | null
  callStatus: BackendLeadCallStatusBrief | null
  assignedEmployee: BackendLeadEmployeeBrief | null
  assignedByEmployee?: BackendLeadEmployeeBrief | null
  assignedByUser?: BackendLeadUserBrief | null
  createdByEmployee: BackendLeadEmployeeBrief | null
  createdByUser: BackendLeadUserBrief
  notes?: BackendLeadNote[]
  jdCount?: number
  createdAt: string
  updatedAt: string
}

/** POST /leads/assign/bulk */
export type BulkAssignLeadsBody = {
  leadIds: string[]
  employeeId: string
}

export type BulkAssignLeadsResult = {
  assigned: number
  skipped: number
}

export type LeadJdFile = {
  id: string
  url: string
  originalName: string
  mimeType: string
  sizeBytes: number
  createdAt: string
}

export type LeadJd = {
  id: string
  title: string | null
  text: string | null
  createdAt: string
  createdBy: { id: string; name: string }
  files: LeadJdFile[]
}

/** Shared shape for a JD entered in the UI before upload. */
export type LeadJdDraft = {
  title: string
  text: string
  files: File[]
}

export type LeadsPagination = {
  page: number
  limit: number
  total: number
  totalPages: number
}

export type LeadsPage = {
  items: BackendLead[]
  pagination: LeadsPagination
}

export type ListLeadsArgs = {
  page?: number
  limit?: number
  status?: BackendLeadStatus
  priority?: BackendLeadPriority
  sourceId?: string
  categoryId?: string
  callStatusId?: string
  assignedEmployeeId?: string
  /** Only leads without an owner. */
  unassigned?: boolean
  /** Only leads with an owner. */
  assigned?: boolean
  search?: string
  /** Employees: `mine` (assigned to or created by me) or `pool` (unassigned). */
  view?: LeadListView
  createdByEmployeeId?: string
  /** YYYY-MM-DD, local office dates. */
  createdFrom?: string
  createdTo?: string
  /** Leads with a call logged on this local date (optionally by one employee). */
  calledOn?: string
  calledByEmployeeId?: string
  /** Assigned leads without a call status, or in a follow-up status. */
  needsAction?: boolean
  sortOrder?: 'asc' | 'desc'
}

export type LeadListView = 'mine' | 'pool'

/** POST /leads/claim */
export type ClaimLeadsBody = {
  leadIds: string[]
}

export type ClaimLeadsResult = {
  assigned: number
  skipped: number
}

/** PATCH /leads/call-status/bulk */
export type BulkCallStatusBody = {
  leadIds: string[]
  callStatusId: string
  /** YYYY-MM-DD; required for Future Hiring. */
  callbackDate?: string
}

export type BulkCallStatusResult = {
  updated: number
  skipped: number
}

/** GET /leads/analytics/activity */
export type LeadActivityArgs = {
  fromDate: string
  toDate: string
  employeeId?: string
}

export type LeadActivityDay = {
  date: string
  employeeId: string
  created: number
  called: number
  byCallStatus: Array<{ callStatusId: string; count: number }>
}

export type LeadActivityToday = {
  employeeId: string
  generated: number
  called: number
  needsAction: number
}

export type LeadActivityResult = {
  fromDate: string
  toDate: string
  today: string
  employees: Array<{ id: string; employeeCode: string; name: string }>
  callStatuses: Array<{ id: string; code: string; name: string; needsFollowUp: boolean }>
  todayByEmployee: LeadActivityToday[]
  totals: {
    created: number
    called: number
    generatedToday: number
    calledToday: number
    needsAction: number
  }
  days: LeadActivityDay[]
}

/** GET /leads/analytics/me */
export type MyLeadOverviewArgs = {
  fromDate: string
  toDate: string
}

export type MyLeadOverviewMetrics = {
  calls: number
  leadsCreated: number
  jdsReceived: number
  followUpsDone: number
  notInterested: number
  notHiring: number
  futureHiring: number
}

export type MyLeadOverviewDay = MyLeadOverviewMetrics & {
  date: string
  /** Weekly off or holiday name, null on working days. */
  offDay: string | null
}

export type MyLeadOverviewEvent = {
  id: string
  type: 'call' | 'lead' | 'jd'
  at: string
  leadId: string
  leadName: string
  detail: string | null
}

export type MyLeadOverviewResult = {
  fromDate: string
  toDate: string
  todayDate: string
  yesterdayDate: string
  days: MyLeadOverviewDay[]
  totals: MyLeadOverviewMetrics
  today: MyLeadOverviewMetrics
  yesterday: MyLeadOverviewMetrics
  callsByHour: Array<{ hour: number; calls: number }>
  outcomesToday: Array<{
    key: 'followUp' | 'notInterested' | 'notHiring' | 'futureHiring' | 'other'
    label: string
    count: number
  }>
  activityToday: MyLeadOverviewEvent[]
  /** Future Hiring leads to call back today or earlier (oldest first, max 20). */
  callbacksDue: MyLeadCallback[]
  callbacksDueCount: number
  callbacksUpcoming7d: number
}

/** GET /leads/analytics/overview (assigners) */
export type LeadsAdminOverviewResult = {
  needsAttention: BackendLead[]
  needsAttentionCount: number
  recentActivity: Array<{
    id: string
    type: 'created' | 'status' | 'assignment' | 'note'
    summary: string
    leadId: string
    leadName: string
    createdBy: string
    createdAt: string
  }>
  sources: Array<{ name: string; value: number }>
  duplicatePairs: number
}

export type MyLeadCallback = {
  leadId: string
  leadName: string
  phone: string
  callbackDate: string
  overdue: boolean
}

/** POST /leads */
export type CreateLeadBody = {
  fullName?: string
  email: string
  phone: string
  companyName?: string
  position?: string
  vacancy?: string
  remarks?: string
  leadDate?: string
  callStatusId?: string
  callbackDate?: string
  sourceId: string
  categoryId?: string
  priority?: BackendLeadPriority
  estimatedValue?: number
  attachmentUrl?: string
}

/** PATCH /leads/:id — contact/value fields only */
export type UpdateLeadBody = {
  fullName?: string
  email?: string
  phone?: string
  companyName?: string | null
  position?: string | null
  vacancy?: string | null
  remarks?: string | null
  leadDate?: string | null
  callStatusId?: string | null
  callbackDate?: string
  sourceId?: string
  categoryId?: string | null
  estimatedValue?: number | null
  attachmentUrl?: string | null
}

/** PATCH /leads/:id/assign */
export type AssignLeadBody = {
  employeeId: string
}

/** PATCH /leads/:id/status */
export type UpdateLeadStatusBody = {
  status: BackendLeadStatus
}

/** PATCH /leads/:id/priority */
export type UpdateLeadPriorityBody = {
  priority: BackendLeadPriority
}

/** POST /leads/:id/notes */
export type AddLeadNoteBody = {
  body: string
}

/** POST /leads/duplicate-check */
export type DuplicateCheckBody = {
  email?: string
  phone?: string
  companyName?: string
  position?: string
}

export type DuplicateCheckMatch = {
  id: string
  fullName: string
  email: string
  phone: string
  status: BackendLeadStatus
  companyName: string | null
  position: string | null
  createdByUserId: string
  assignedEmployeeId: string | null
  ownerEmployeeId: string | null
  ownerUserId: string
  isOwnedByOther: boolean
  matchReasons: string[]
}

export type DuplicateCheckResult = {
  matches: DuplicateCheckMatch[]
  hasForeignOwner: boolean
}

export type BulkUploadResult = {
  created: number
  skippedDuplicates: number
  errors: Array<{ row: number; message: string }>
  createdIds: string[]
}

export type ImportSheetsBody = {
  dryRun?: boolean
  sheetKinds?: Array<'LEADS' | 'PS'>
}

export type SheetSyncResultItem = {
  sheetKind: string
  dryRun: boolean
  imported: number
  updated: number
  skipped: number
  errors: number
  message: string | null
  syncLogId: string
  createdAt: string
}

export type ImportSheetsResult = {
  results: SheetSyncResultItem[]
}

export type SheetSyncLog = {
  id: string
  sheetKind: string
  triggeredBy: string
  imported: number
  updated: number
  skipped: number
  errors: number
  message: string | null
  details: unknown
  createdAt: string
}

export type SheetSyncLogsPage = {
  items: SheetSyncLog[]
}

/** GET /leads/analytics */
export type LeadAnalyticsArgs = {
  fromDate?: string
  toDate?: string
}

export type LeadAnalyticsResult = {
  total: number
  wonCount: number
  lostCount: number
  byStatus: Array<{ status: BackendLeadStatus; count: number }>
  byPriority: Array<{ priority: BackendLeadPriority; count: number }>
}

/** GET /leads/analytics/employees */
export type LeadEmployeeAnalyticsArgs = {
  fromDate?: string
  toDate?: string
  assignedEmployeeId?: string
}

export type LeadCallStatusCount = {
  callStatusId: string | null
  name: string
  count: number
}

export type LeadEmployeeAnalyticsRow = {
  employeeId: string | null
  employeeName: string
  employeeCode: string | null
  total: number
  unsetCount: number
  byCallStatus: LeadCallStatusCount[]
}

export type LeadEmployeeAnalyticsDaily = {
  date: string
  total: number
  byCallStatus: LeadCallStatusCount[]
}

export type LeadEmployeeAnalyticsResult = {
  totals: {
    total: number
    assigned: number
    unassigned: number
    byCallStatus: LeadCallStatusCount[]
  }
  byEmployee: LeadEmployeeAnalyticsRow[]
  daily: LeadEmployeeAnalyticsDaily[]
}

export type {
  BackendLeadSource,
  LeadSourcesPage,
  ListLeadSourcesArgs as LeadTaxonomyListArgs,
} from './leadSourcesApi.types'

export type {
  BackendLeadCategory,
  LeadCategoriesPage,
} from './leadCategoriesApi.types'

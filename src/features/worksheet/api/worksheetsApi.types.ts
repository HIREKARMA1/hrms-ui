export type WorksheetDayStatus = 'DRAFT' | 'SUBMITTED'
export type WorksheetSlotKind = 'WORK' | 'BREAK'
export type WorksheetItemStatus = 'EMPTY' | 'DONE' | 'IN_PROGRESS' | 'BLOCKED'

export type WorksheetBreak = {
  id: string
  label: string
  startMinutes: number
  endMinutes: number
  sortOrder: number
}

export type WorksheetSettings = {
  id: string
  slotMinutes: number
  workdayStartMinutes: number
  workdayEndMinutes: number
  targetMinutes: number
  dailyBreakMinutes: number
  breaks: WorksheetBreak[]
  createdAt: string
  updatedAt: string
}

export type WorksheetCategory = {
  id: string
  name: string
  isActive: boolean
  sortOrder: number
  createdAt: string
  updatedAt: string
}

export type WorksheetSlot = {
  id: string
  startMinutes: number
  endMinutes: number
  kind: WorksheetSlotKind
  breakLabel: string | null
  categoryId: string | null
  categoryName: string | null
  title: string | null
  description: string | null
  itemStatus: WorksheetItemStatus
  sortOrder: number
}

export type WorksheetDay = {
  id: string
  employeeId: string
  workDate: string
  status: WorksheetDayStatus
  summary: string | null
  submittedAt: string | null
  submittedByUserId: string | null
  filledMinutes: number
  counts: {
    done: number
    inProgress: number
    blocked: number
    empty: number
  }
  slots: WorksheetSlot[]
  employee?: {
    id: string
    employeeCode: string
    firstName: string
    lastName: string
    departmentId: string | null
  }
  createdAt: string
  updatedAt: string
}

export type WorksheetEditState = 'TODAY' | 'WINDOW_OPEN' | 'LOCKED' | 'SUBMITTED' | 'FUTURE'

export type WorksheetEditRequestStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'USED'
  | 'CANCELLED'
  | 'EXPIRED'

export type WorksheetEditAccess = {
  editable: boolean
  state: WorksheetEditState
  editUntil: string | null
  activeRequestId: string | null
  pendingRequestId: string | null
  latestRequest: {
    id: string
    status: WorksheetEditRequestStatus
    editUntil: string | null
    reviewRemark: string | null
    createdAt: string
  } | null
}

export type WorksheetDayWithAccess = WorksheetDay & { access?: WorksheetEditAccess }

export type WorksheetMyEditRequestBrief = {
  id: string
  workDate: string
  status: WorksheetEditRequestStatus
  editUntil: string | null
  reviewRemark: string | null
  createdAt: string
}

export type WorksheetCellState =
  | 'SUBMITTED'
  | 'DRAFT'
  | 'MISSING'
  | 'PENDING'
  | 'OFF'
  | 'LEAVE'
  | 'NOT_JOINED'
  | 'FUTURE'

export type WorksheetGridDate = {
  date: string
  weekday: string
  isOff: boolean
  offReason: string | null
}

export type WorksheetGridCell = {
  state: WorksheetCellState
  submittedAt: string | null
  filledMinutes: number
}

export type WorksheetGridEmployee = {
  id: string
  employeeCode: string
  firstName: string
  lastName: string
  designation: string
  departmentId: string | null
  departmentName: string | null
  cells: Record<string, WorksheetGridCell>
  submitted: number
  expected: number
}

export type WorksheetGrid = {
  from: string
  to: string
  today: string
  dates: WorksheetGridDate[]
  employees: WorksheetGridEmployee[]
  summary: {
    focusDate: string | null
    employees: number
    submitted: number
    draft: number
    missing: number
  }
}

export type WorksheetGridQuery = {
  from: string
  to: string
  departmentId?: string
  status?: 'SUBMITTED' | 'DRAFT' | 'MISSING'
  search?: string
}

export type WorksheetEditRequest = {
  id: string
  workDate: string
  reason: string
  status: WorksheetEditRequestStatus
  windowOpen: boolean
  editUntil: string | null
  reviewRemark: string | null
  reviewedAt: string | null
  reviewedByName: string | null
  usedAt: string | null
  createdAt: string
  eodStatus: 'SUBMITTED' | 'DRAFT' | 'MISSING'
  eodSubmittedAt: string | null
  employee: {
    id: string
    employeeCode: string
    firstName: string
    lastName: string
    designation: string
    departmentId: string | null
    departmentName: string | null
  }
}

export type WorksheetEditRequestDetail = WorksheetEditRequest & {
  attendance: {
    firstIn: string | null
    lastOut: string | null
    status: string
    workMode?: string
  } | null
}

export type WorksheetEditRequestTab = 'PENDING' | 'APPROVED' | 'REJECTED' | 'ALL'

export type WorksheetEditRequestSummary = {
  tabs: { pending: number; approved: number; rejected: number; all: number }
  pending: number
  approvedThisMonth: number
  rejectedThisMonth: number
  openWindows: number
}

export type WorksheetHistoryMetrics = {
  submitted: number
  missing: number
  draft: number
  avgMinutes: number
}

export type WorksheetEmployeeBrief = {
  id: string
  employeeCode: string
  firstName: string
  lastName: string
  email: string
  departmentId: string | null
  departmentName: string | null
}

export type PatchWorksheetSettingsBody = {
  workdayStartMinutes?: number
  workdayEndMinutes?: number
  targetMinutes?: number
  dailyBreakMinutes?: number
}

export type CreateWorksheetSlotBody = {
  startMinutes: number
  endMinutes: number
  categoryId?: string | null
  title: string
  description?: string | null
  itemStatus?: WorksheetItemStatus
}

export type UpdateWorksheetSlotBody = {
  startMinutes?: number
  endMinutes?: number
  categoryId?: string | null
  title?: string | null
  description?: string | null
  itemStatus?: WorksheetItemStatus
}

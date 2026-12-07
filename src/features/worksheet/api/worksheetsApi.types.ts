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

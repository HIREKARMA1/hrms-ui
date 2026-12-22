/**
 * Types for overtime, bonus runs, and incentives in Variable Pay.
 * Used by services, utils, and Variable Pay tab components.
 */

export type ItemApprovalStatus = 'Pending approval' | 'Approved' | 'Rejected'

export type BonusRunStatus = 'Draft' | 'Approved' | 'Paid'

export type BonusRunType = 'Statutory' | 'Festival' | 'Performance' | 'Other'

export type OvertimeRateBase = 'Basic' | 'Gross'

export type OvertimeEntry = {
  id: string
  employeeId: string
  payrollMonth: string
  hours: number
  ratePerHour: number
  amount: number
  source: 'Manual'
  note?: string
  status: ItemApprovalStatus
  rejectionReason?: string
}

export type IncentiveType =
  | 'Sales commission'
  | 'Target incentive'
  | 'Referral'
  | 'Other'

export type IncentiveEntry = {
  id: string
  employeeId: string
  payrollMonth: string
  incentiveType: IncentiveType
  amount: number
  note?: string
  status: ItemApprovalStatus
  rejectionReason?: string
}

export type BonusRunLine = {
  employeeId: string
  included: boolean
  amount: number
  eligibleMonths?: number
}

export type BonusRun = {
  id: string
  bonusType: BonusRunType
  periodLabel: string
  payoutMonth: string
  status: BonusRunStatus
  lines: BonusRunLine[]
  createdAt: string
}

export type VariablePayTotals = {
  overtime: number
  bonus: number
  incentive: number
  total: number
}

export type VariablePayKind = 'overtime' | 'bonus' | 'incentive'

// ── API (GET/POST /payroll/variable, /payroll/bonus-runs) ─────────────

export type VariableType = 'OVERTIME' | 'BONUS' | 'INCENTIVE'
export type VariableStatus = 'DRAFT' | 'PENDING' | 'APPROVED' | 'REJECTED'
export type VariableSource = 'MANUAL' | 'ATTENDANCE' | 'EMPLOYEE_REQUEST'
export type BonusCalcMode = 'FIXED' | 'PERCENT_BASIC' | 'PERCENT_GROSS'
export type BonusScope = 'ALL' | 'DEPARTMENT' | 'PICK'

export type VariableEntryDto = {
  id: string
  type: VariableType
  employeeId: string
  employeeName: string
  employeeCode: string
  department: string | null
  periodMonth: string
  workDate: string | null
  fromTime: string | null
  toTime: string | null
  hours: number | null
  rate: number | null
  amount: number
  source: VariableSource
  subType: string | null
  basis: string | null
  description: string | null
  status: VariableStatus
  rejectionReason: string | null
  bonusRunId: string | null
  reviewedAt: string | null
  createdAt: string
}

export type VariableCounts = { overtime: number; bonus: number; incentives: number }

export type VariableListDto = {
  items: VariableEntryDto[]
  summary: {
    entries: number
    totalHours: number
    totalAmount: number
    pending: number
    approved: number
  }
  counts: VariableCounts
}

export type VariableListArgs = {
  year: number
  month: number
  type: 'OVERTIME' | 'INCENTIVE'
  status?: 'PENDING' | 'APPROVED' | 'REJECTED'
  search?: string
}

export type CreateVariableBody = {
  employeeId: string
  type: 'OVERTIME' | 'INCENTIVE'
  periodMonth: string
  workDate?: string | null
  hours?: number | null
  rate?: number | null
  amount: number
  source?: VariableSource
  subType?: string | null
  basis?: string | null
  description?: string | null
  submit: 'approve' | 'pending'
}

export type OvertimeRateDto = { employeeId: string; rate: number | null; monthlyGross: number | null }

export type LeadBasisDto = {
  leadsCreated: number
  jdsReceived: number
  calls: number
  basis: string
}

export type BonusRunDto = {
  id: string
  name: string
  bonusType: string
  payoutMonth: string
  calcMode: BonusCalcMode
  value: number
  scope: BonusScope
  departmentId: string | null
  status: VariableStatus
  rejectionReason: string | null
  employees: number
  employeeIds: string[]
  total: number
  createdByName: string | null
  reviewedByName: string | null
  createdAt: string
}

export type BonusRunListDto = {
  items: BonusRunDto[]
  summary: { runs: number; totalAmount: number; employees: number; drafts: number }
  counts: VariableCounts
}

export type BonusPreviewRow = {
  employeeId: string
  name: string
  employeeCode: string
  departmentId: string | null
  department: string | null
  basic: number | null
  gross: number | null
  bonus: number
  eligible: boolean
  inScope: boolean
}

export type BonusPreviewBody = {
  year: number
  month: number
  calcMode: BonusCalcMode
  value: number
  scope: BonusScope
  departmentId?: string | null
  employeeIds?: string[]
}

export type SaveBonusRunBody = BonusPreviewBody & {
  name: string
  bonusType: string
  employeeIds: string[]
  submit: boolean
}

export type MyVariableDto = {
  items: VariableEntryDto[]
  summary: {
    total: number
    overtime: number
    overtimeHours: number
    bonus: number
    bonusLabel: string | null
    incentives: number
    incentiveLabel: string | null
    pending: number
    pendingCount: number
  }
  rate: number | null
  counts: VariableCounts
}

export type RequestOvertimeBody = {
  date: string
  fromTime: string
  toTime: string
  reason: string
}

export type ApprovedVariableTotals = {
  overtime: number
  bonus: number
  incentive: number
  other: number
  pendingCount: number
  pendingAmount: number
}

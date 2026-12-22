import type { ApprovedVariableTotals } from './variablePay'

export type PayslipLine = { code?: string; name?: string; amount?: number }

export type SlipState = 'NOT_GENERATED' | 'GENERATED' | 'OUTDATED'
export type SalaryState = 'PENDING' | 'PARTIAL' | 'PAID' | 'OVERPAID'
export type NextStep =
  | 'PROCESS'
  | 'REVISE'
  | 'PAY'
  | 'PAY_BALANCE'
  | 'EPF'
  | 'DONE'
  | 'NO_STRUCTURE'
export type StatutoryStatus = 'PENDING' | 'SENT' | 'SETTLED' | 'NOT_APPLICABLE'
export type PaymentMode = 'NEFT' | 'IMPS' | 'RTGS' | 'CHEQUE' | 'CASH'
export type RevisionStatus = 'DRAFT' | 'PUBLISHED' | 'SUPERSEDED'

export type LopSuggestionDto = { days: number; dates: string[] }

export type EmployeeMonthRow = {
  employeeId: string
  employeeCode: string
  name: string
  designation: string | null
  department: string | null
  structure: {
    id: string
    versionNo: number
    effectiveFrom: string | null
    pfApplicable: boolean
    esiApplicable: boolean
    defaultPayCycleDay: number | null
  } | null
  payslip: {
    id: string
    cycleDay: number
    gross: number
    net: number
    lopDays: number
    workingDays: number
    payableDays: number
    amountPaid: number
    balance: number
    salaryPaymentStatus: 'PENDING' | 'SENT'
    salarySentAt: string | null
    epfStatus: StatutoryStatus
    esiStatus: StatutoryStatus
    publishedRevisionNo: number
  } | null
  draft: { revisionNo: number; gross: number; net: number; lopDays: number } | null
  expected: { gross: number; net: number; lopDays: number } | null
  suggestedLop: LopSuggestionDto
  slipState: SlipState
  salaryState: SalaryState
  nextStep: NextStep
  variable?: ApprovedVariableTotals
}

export type EmployeeMonthSummary = {
  employees: number
  processed: number
  paid: number
  epfApplicable: number
  epfSent: number
  epfPending: number
  outdated: number
  netPayout: number
  amountPaid: number
}

export type EmployeeMonthDto = {
  year: number
  month: number
  summary: EmployeeMonthSummary
  items: EmployeeMonthRow[]
}

export type PayslipRevisionDto = {
  id: string
  revisionNo: number
  status: RevisionStatus
  workingDays: number
  payableDays: number
  lopDays: number
  overtimeAmount: number
  otherEarning: number
  otherDeduction: number
  variableOvertime?: number
  variableOther?: number
  earnings: PayslipLine[]
  deductions: PayslipLine[]
  employerContributions: PayslipLine[]
  gross: number
  net: number
  publishedAt: string | null
  notifiedAt: string | null
  downloadedAt: string | null
  createdByName: string | null
  createdAt: string
}

export type PayrollPaymentDto = {
  id: string
  kind: 'SALARY' | 'ADJUSTMENT'
  mode: PaymentMode
  paidOn: string | null
  bankName: string | null
  accountMasked: string | null
  reference: string | null
  amount: number
  createdByName: string | null
  createdAt: string
}

export type PayslipDetailDto = {
  id: string
  variable?: ApprovedVariableTotals
  employeeId: string
  year: number
  month: number
  cycleDay: number
  workingDays: number
  payableDays: number
  lopDays: number
  earnings: PayslipLine[]
  deductions: PayslipLine[]
  employerContributions: PayslipLine[]
  gross: number
  net: number
  amountPaid: number
  balance: number
  salaryState: SalaryState
  salaryPaymentStatus: 'PENDING' | 'SENT'
  salarySentAt: string | null
  epfStatus: StatutoryStatus
  esiStatus: StatutoryStatus
  publishedRevisionNo: number
  published: PayslipRevisionDto | null
  draft: PayslipRevisionDto | null
  revisions: PayslipRevisionDto[]
  payments: PayrollPaymentDto[]
  employee: {
    id: string
    employeeCode: string
    firstName: string
    lastName: string
    designation: string | null
    department: string | null
    bankName: string | null
    accountMasked: string | null
    ifsc: string | null
  }
}

export type PayrollActivityAction =
  | 'LOP_UPDATED'
  | 'SLIP_GENERATED'
  | 'REVISION_DRAFTED'
  | 'REVISION_PUBLISHED'
  | 'SALARY_PAID'
  | 'ADJUSTMENT_PAID'
  | 'EPF_SENT'
  | 'NOTIFIED'
  | 'DOWNLOADED'

export type PayrollActivityDto = {
  id: string
  payslipId: string | null
  action: PayrollActivityAction
  detail: string | null
  byName: string | null
  at: string
  year?: number | null
  month?: number | null
}

export type SalaryTimelineMonth = {
  id: string
  year: number
  month: number
  gross: number
  lopDays: number
  net: number
  amountPaid: number
  salaryState: SalaryState
  salarySentAt: string | null
  epfStatus: StatutoryStatus
  publishedRevisionNo: number
}

export type SalaryTimelineDto = {
  months: SalaryTimelineMonth[]
  activity: PayrollActivityDto[]
}

export type MyPayslipDto = {
  id: string
  year: number
  month: number
  cycleDay: number
  workingDays: number
  payableDays: number
  lopDays: number
  gross: number
  net: number
  deductionsTotal: number
  earnings: PayslipLine[]
  deductions: PayslipLine[]
  salaryPaymentStatus: 'PENDING' | 'SENT'
  salaryState: SalaryState
  paidOn: string | null
  paymentMode: PaymentMode | null
  bankLabel: string | null
  epfStatus: StatutoryStatus
  esiStatus: StatutoryStatus
  revisionNo: number
  publishedAt: string
  isNew: boolean
}

export type MyPayslipsDto = {
  employee: { name: string; code: string; designation: string | null } | null
  items: MyPayslipDto[]
}

export type GeneratePayslipBody = {
  employeeId: string
  year: number
  month: number
  cycleDay?: 10 | 20
  lopDays?: number
  workingDays?: number
  overtimeAmount?: number
  otherEarning?: number
  otherDeduction?: number
  markSalarySent?: boolean
  markEpfSent?: boolean
  markEsiSent?: boolean
  publish?: boolean
  notes?: string | null
}

export type RecordPaymentBody = {
  id: string
  amount: number
  mode: PaymentMode
  paidOn: string
  reference?: string | null
  bankName?: string | null
  accountMasked?: string | null
  kind?: 'SALARY' | 'ADJUSTMENT'
}

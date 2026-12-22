/**
 * Employee payroll records: process preview (mirrors hrms-server payslip proration),
 * slip/salary labels, next step, flow strip counts and export.
 */

import type {
  EmployeeMonthRow,
  EmployeeMonthSummary,
  NextStep,
  PayslipLine,
  SalaryState,
  SlipState,
  StatutoryStatus,
} from '../types/payslipRecords'
import type { SalaryStructure } from '../types/salaryStructure'
import { resolveSalaryLines } from './salaryLineCalc'

/** Finance convention used by the server: prorate against a 30-day month. */
export const PAYROLL_WORKING_DAYS = 30

export function round2(n: number) {
  return Math.round((n + Number.EPSILON) * 100) / 100
}

export type PreviewLine = { code: string; name: string; full: number; payable: number }

export type ProcessInputs = {
  lopDays: number
  overtimeAmount: number
  otherEarning: number
  otherDeduction: number
  workingDays?: number
}

export type ProcessPreview = {
  workingDays: number
  payableDays: number
  lopDays: number
  earnings: PreviewLine[]
  deductions: PreviewLine[]
  employer: PreviewLine[]
  grossFull: number
  grossAfterLop: number
  lopDeduction: number
  gross: number
  totalDeductions: number
  net: number
}

export function processPreview(
  structure: Pick<SalaryStructure, 'lines' | 'monthlyCtc' | 'flags'> | undefined,
  inputs: ProcessInputs,
): ProcessPreview | null {
  if (!structure?.lines?.length) return null
  const workingDays = inputs.workingDays ?? PAYROLL_WORKING_DAYS
  const lopDays = Math.max(0, Math.min(workingDays, inputs.lopDays || 0))
  const payableDays = workingDays - lopDays
  const factor = workingDays > 0 ? payableDays / workingDays : 0
  const resolved = resolveSalaryLines(structure.monthlyCtc ?? 0, structure.lines, structure.flags)

  const linesOf = (type: 'EARNING' | 'DEDUCTION' | 'EMPLOYER') =>
    resolved.lines
      .filter((l) => l.type === type)
      .map((l) => ({
        code: l.code,
        name: l.name,
        full: round2(l.monthly),
        payable: round2(round2(l.monthly) * factor),
      }))

  const earnings = linesOf('EARNING')
  const deductions = linesOf('DEDUCTION')
  const employer = linesOf('EMPLOYER')
  const ot = Math.max(0, inputs.overtimeAmount || 0)
  const extra = Math.max(0, inputs.otherEarning || 0)
  const otherDed = Math.max(0, inputs.otherDeduction || 0)
  if (ot > 0) earnings.push({ code: 'OVERTIME', name: 'Overtime', full: ot, payable: ot })
  if (extra > 0) {
    earnings.push({ code: 'OTHER_EARNING', name: 'Other earning', full: extra, payable: extra })
  }
  if (otherDed > 0) {
    deductions.push({ code: 'OTHER_DED', name: 'Other deduction', full: otherDed, payable: otherDed })
  }

  const sum = (rows: PreviewLine[], key: 'full' | 'payable') =>
    round2(rows.reduce((s, r) => s + r[key], 0))
  const structureEarnings = earnings.filter((e) => e.code !== 'OVERTIME' && e.code !== 'OTHER_EARNING')
  const grossFull = sum(structureEarnings, 'full')
  const grossAfterLop = sum(structureEarnings, 'payable')
  const gross = sum(earnings, 'payable')
  const totalDeductions = sum(deductions, 'payable')

  return {
    workingDays,
    payableDays,
    lopDays,
    earnings,
    deductions,
    employer,
    grossFull,
    grossAfterLop,
    lopDeduction: round2(grossFull - grossAfterLop),
    gross,
    totalDeductions,
    net: round2(gross - totalDeductions),
  }
}

export type PayslipTableRow = { label: string; amount: number }

const EARNING_LABELS: Record<string, string> = {
  BASIC: 'Basic Salary',
  HRA: 'HRA',
  SPECIAL_ALLOWANCE: 'Special Allowance',
}

function amountOf(rows: PayslipLine[], code: string) {
  return rows.filter((r) => r.code === code).reduce((s, r) => s + Number(r.amount ?? 0), 0)
}

/** Same rows as the server PDF so the preview matches the downloaded slip. */
export function payslipTableRows(earnings: PayslipLine[], deductions: PayslipLine[]) {
  const earningRows: PayslipTableRow[] = earnings
    .filter((r) => r.code !== 'OVERTIME' && r.code !== 'OTHER_EARNING')
    .map((r) => ({
      label: EARNING_LABELS[r.code ?? ''] ?? r.name ?? r.code ?? '—',
      amount: Number(r.amount ?? 0),
    }))
  earningRows.push({ label: 'Overtime', amount: amountOf(earnings, 'OVERTIME') })
  earningRows.push({ label: 'Other earning', amount: amountOf(earnings, 'OTHER_EARNING') })

  const fixed = new Set(['PF_EMPLOYEE', 'ESI_EMPLOYEE', 'PT', 'OTHER_DED'])
  const deductionRows: PayslipTableRow[] = [
    { label: 'Provident Fund (PF)', amount: amountOf(deductions, 'PF_EMPLOYEE') },
    { label: 'ESI', amount: amountOf(deductions, 'ESI_EMPLOYEE') },
    { label: 'Professional tax', amount: amountOf(deductions, 'PT') },
    ...deductions
      .filter((r) => !fixed.has(r.code ?? ''))
      .map((r) => ({ label: r.name ?? r.code ?? '—', amount: Number(r.amount ?? 0) })),
    { label: 'Other deduction', amount: amountOf(deductions, 'OTHER_DED') },
  ]
  const total = (rows: PayslipTableRow[]) => round2(rows.reduce((s, r) => s + r.amount, 0))
  return {
    earningRows,
    deductionRows,
    totalEarnings: total(earningRows),
    totalDeductions: total(deductionRows),
  }
}

export const SLIP_STATE_LABEL: Record<SlipState, string> = {
  NOT_GENERATED: 'Not generated',
  GENERATED: 'Generated',
  OUTDATED: 'Outdated',
}

export function salaryStateLabel(state: SalaryState, amountPaid = 0) {
  if (state === 'PENDING') return 'Pending'
  if (state === 'PARTIAL') return `Paid ₹${amountPaid.toLocaleString('en-IN')}`
  if (state === 'OVERPAID') return 'Overpaid'
  return 'Paid'
}

export function epfLabel(status: StatutoryStatus | null | undefined) {
  if (!status || status === 'NOT_APPLICABLE') return '—'
  return status === 'PENDING' ? 'Pending' : 'Sent'
}

export const NEXT_STEP_LABEL: Record<NextStep, string> = {
  PROCESS: 'Process',
  REVISE: 'Revise slip',
  PAY: 'Mark paid',
  PAY_BALANCE: 'Pay balance',
  EPF: 'Mark EPF sent',
  DONE: 'Done',
  NO_STRUCTURE: 'Set salary',
}

export type FlowStep = { id: string; label: string; done: number; total: number }

export function payrollFlowSteps(summary: EmployeeMonthSummary, rows: EmployeeMonthRow[]): FlowStep[] {
  const payable = rows.filter((r) => r.structure || r.payslip).length
  const current = rows.filter((r) => r.slipState === 'GENERATED').length
  return [
    { id: 'lop', label: 'Review LOP & inputs', done: current, total: payable },
    { id: 'process', label: 'Process salary', done: summary.processed, total: payable },
    { id: 'slip', label: 'Generate slip', done: current, total: payable },
    { id: 'paid', label: 'Mark salary paid', done: summary.paid, total: summary.processed },
    { id: 'epf', label: 'Mark EPF sent', done: summary.epfSent, total: summary.epfApplicable },
  ]
}

export const RECORD_STATUS_FILTERS = [
  { value: 'all', label: 'All statuses' },
  { value: 'not-generated', label: 'Slip not generated' },
  { value: 'outdated', label: 'Slip outdated' },
  { value: 'generated', label: 'Slip generated' },
  { value: 'salary-pending', label: 'Salary pending' },
  { value: 'salary-paid', label: 'Salary paid' },
  { value: 'epf-pending', label: 'EPF pending' },
] as const

export type RecordStatusFilter = (typeof RECORD_STATUS_FILTERS)[number]['value']

/** Maps the legacy `?status=Paid|Pending` deep link onto the record filters. */
export function recordFilterFromPaymentStatus(status: string | null): RecordStatusFilter {
  if (status === 'Paid') return 'salary-paid'
  if (status === 'Pending') return 'salary-pending'
  return 'all'
}

export function filterRecords(
  rows: EmployeeMonthRow[],
  filters: { search: string; department: string; status: RecordStatusFilter },
) {
  const q = filters.search.trim().toLowerCase()
  return rows.filter((r) => {
    if (q && !`${r.name} ${r.employeeCode}`.toLowerCase().includes(q)) return false
    if (filters.department !== 'all' && (r.department ?? '') !== filters.department) return false
    switch (filters.status) {
      case 'not-generated':
        return r.slipState === 'NOT_GENERATED'
      case 'outdated':
        return r.slipState === 'OUTDATED'
      case 'generated':
        return r.slipState === 'GENERATED'
      case 'salary-pending':
        return Boolean(r.payslip) && (r.salaryState === 'PENDING' || r.salaryState === 'PARTIAL')
      case 'salary-paid':
        return r.salaryState === 'PAID' || r.salaryState === 'OVERPAID'
      case 'epf-pending':
        return r.payslip?.epfStatus === 'PENDING'
      default:
        return true
    }
  })
}

export function maskAccount(accountNumber: string | null | undefined) {
  const digits = (accountNumber ?? '').replace(/\s+/g, '')
  return digits ? `•••• ${digits.slice(-4)}` : ''
}

function cell(value: string | number) {
  const text = String(value)
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

export function employeePayrollCsv(rows: EmployeeMonthRow[]) {
  const header = [
    'Code',
    'Name',
    'Department',
    'LOP days',
    'Gross',
    'Net',
    'Amount paid',
    'Balance',
    'Slip',
    'Salary',
    'EPF',
    'Revision',
  ]
  const lines = rows.map((r) =>
    [
      r.employeeCode,
      r.name,
      r.department ?? '',
      r.payslip ? r.payslip.lopDays : '',
      r.payslip ? r.payslip.gross : '',
      r.payslip ? r.payslip.net : '',
      r.payslip ? r.payslip.amountPaid : '',
      r.payslip ? r.payslip.balance : '',
      SLIP_STATE_LABEL[r.slipState],
      r.payslip ? salaryStateLabel(r.salaryState, r.payslip.amountPaid) : '',
      epfLabel(r.payslip?.epfStatus),
      r.payslip ? r.payslip.publishedRevisionNo : '',
    ]
      .map(cell)
      .join(','),
  )
  return [header.join(','), ...lines].join('\n')
}

const DATE_TIME = new Intl.DateTimeFormat('en-IN', {
  day: '2-digit',
  month: 'short',
  hour: 'numeric',
  minute: '2-digit',
})

export function formatActivityTime(iso: string) {
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? '' : DATE_TIME.format(d)
}

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

export function monthLabel(year: number, month: number, short = false) {
  const name = MONTHS[month - 1] ?? String(month)
  return `${short ? name.slice(0, 3) : name} ${year}`
}

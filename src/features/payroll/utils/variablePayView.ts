/**
 * Labels, month helpers, estimates and CSV builders for the Variable Pay screens
 * (admin tab and employee My Variable Pay).
 */

import type {
  BonusCalcMode,
  BonusPreviewRow,
  BonusRunDto,
  BonusScope,
  VariableEntryDto,
  VariableSource,
  VariableStatus,
} from '../types/variablePay'

export const VARIABLE_STATUS_LABEL: Record<VariableStatus, string> = {
  DRAFT: 'Draft',
  PENDING: 'Pending approval',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
}

export const VARIABLE_SOURCE_LABEL: Record<VariableSource, string> = {
  MANUAL: 'Manual',
  ATTENDANCE: 'From attendance',
  EMPLOYEE_REQUEST: 'Employee request',
}

export const BONUS_CALC_LABEL: Record<BonusCalcMode, string> = {
  FIXED: 'Fixed amount',
  PERCENT_BASIC: '% of Basic',
  PERCENT_GROSS: '% of Gross',
}

export const BONUS_SCOPE_LABEL: Record<BonusScope, string> = {
  ALL: 'All',
  DEPARTMENT: 'Department',
  PICK: 'Pick',
}

export const BONUS_TYPES = ['Festival', 'Performance', 'Annual', 'Statutory', 'Joining', 'Other']

export const INCENTIVE_KINDS = [
  'Sales incentive',
  'Lead conversion',
  'Target incentive',
  'Referral',
  'Other',
]

export const VARIABLE_STATUS_FILTERS = [
  { value: 'all', label: 'All statuses' },
  { value: 'PENDING', label: 'Pending approval' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' },
] as const

/** "2026-12" → { year: 2026, month: 12 } */
export function monthParts(payrollMonth: string): { year: number; month: number } {
  const [y, m] = payrollMonth.split('-').map(Number)
  return { year: y, month: m }
}

/** "2026-12" → "2026-12-01" */
export function monthStartDate(payrollMonth: string): string {
  return `${payrollMonth.slice(0, 7)}-01`
}

/** First and last day of the month as YYYY-MM-DD (date input bounds). */
export function monthBounds(payrollMonth: string): { min: string; max: string } {
  const { year, month } = monthParts(payrollMonth)
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const mm = String(month).padStart(2, '0')
  return { min: `${year}-${mm}-01`, max: `${year}-${mm}-${String(last).padStart(2, '0')}` }
}

export function formatDay(value: string | null): string {
  if (!value) return '—'
  const d = new Date(`${value.slice(0, 10)}T00:00:00`)
  if (Number.isNaN(d.getTime())) return value
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
}

function round2(n: number): number {
  return Math.round(n * 100) / 100
}

/** Hours between HH:mm times; past midnight when To is before From. Null when invalid. */
export function hoursBetween(from: string, to: string): number | null {
  const parse = (v: string) => {
    const match = /^(\d{1,2}):(\d{2})$/.exec(v.trim())
    if (!match) return null
    const h = Number(match[1])
    const m = Number(match[2])
    if (h > 23 || m > 59) return null
    return h * 60 + m
  }
  const a = parse(from)
  const b = parse(to)
  if (a == null || b == null || a === b) return null
  const minutes = b > a ? b - a : b + 24 * 60 - a
  return round2(minutes / 60)
}

export function overtimeEstimate(hours: number | null, rate: number | null): number | null {
  if (hours == null || rate == null) return null
  return round2(hours * rate)
}

export function formatHours(hours: number | null | undefined): string {
  if (hours == null) return '—'
  return Number.isInteger(hours) ? `${hours} h` : `${hours.toFixed(2).replace(/0$/, '')} h`
}

/** Same rule as the server: fixed amounts keep paise, percentages round to the rupee. */
export function bonusFor(
  mode: BonusCalcMode,
  value: number,
  basic: number | null,
  gross: number | null,
): number {
  if (!(value > 0)) return 0
  if (mode === 'FIXED') return round2(value)
  const base = mode === 'PERCENT_BASIC' ? basic : gross
  return base ? Math.round((base * value) / 100) : 0
}

export function inBonusScope(
  row: BonusPreviewRow,
  scope: BonusScope,
  departmentId: string,
): boolean {
  if (scope === 'ALL') return true
  if (scope === 'DEPARTMENT') return Boolean(departmentId) && row.departmentId === departmentId
  return false
}

/**
 * Process salary inputs: approved variable pay, keeping manual edits made on the
 * saved revision (revision value + approved now − approved when it was saved).
 */
export function prefillVariable(
  base: {
    overtimeAmount: number
    otherEarning: number
    variableOvertime?: number
    variableOther?: number
  } | null,
  approved: { overtime: number; other: number } | undefined,
): { overtimeAmount: number; otherEarning: number } {
  if (!approved) {
    return { overtimeAmount: base?.overtimeAmount ?? 0, otherEarning: base?.otherEarning ?? 0 }
  }
  if (!base) return { overtimeAmount: approved.overtime, otherEarning: approved.other }
  return {
    overtimeAmount: Math.max(0, round2(base.overtimeAmount + approved.overtime - (base.variableOvertime ?? 0))),
    otherEarning: Math.max(0, round2(base.otherEarning + approved.other - (base.variableOther ?? 0))),
  }
}

/** Rows that will be paid in a bonus run and their total. */
export function bonusSelection(rows: BonusPreviewRow[], included: Set<string>) {
  const paid = rows.filter((r) => r.eligible && included.has(r.employeeId) && r.bonus > 0)
  return { count: paid.length, total: round2(paid.reduce((s, r) => s + r.bonus, 0)) }
}

/** Default inclusion: every eligible employee in scope (Pick starts empty). */
export function defaultBonusSelection(
  rows: BonusPreviewRow[],
  scope: BonusScope,
  departmentId: string,
): Set<string> {
  return new Set(
    rows.filter((r) => r.eligible && inBonusScope(r, scope, departmentId)).map((r) => r.employeeId),
  )
}

export function variableStatusFilter(
  rows: VariableEntryDto[],
  { search, status }: { search: string; status: string },
): VariableEntryDto[] {
  const needle = search.trim().toLowerCase()
  return rows.filter(
    (r) =>
      (status === 'all' || r.status === status) &&
      (!needle || `${r.employeeName} ${r.employeeCode}`.toLowerCase().includes(needle)),
  )
}

function csvCell(value: string | number | null | undefined): string {
  const text = value == null ? '' : String(value)
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

function toCsv(header: string[], rows: Array<Array<string | number | null | undefined>>): string {
  return [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\n')
}

export function overtimeCsv(rows: VariableEntryDto[]): string {
  return toCsv(
    ['Employee', 'Code', 'Date', 'From', 'To', 'Hours', 'Rate / hr', 'Amount', 'Source', 'Status', 'Reason'],
    rows.map((r) => [
      r.employeeName,
      r.employeeCode,
      r.workDate,
      r.fromTime,
      r.toTime,
      r.hours,
      r.rate,
      r.amount,
      VARIABLE_SOURCE_LABEL[r.source],
      VARIABLE_STATUS_LABEL[r.status],
      r.rejectionReason ?? r.description,
    ]),
  )
}

export function incentivesCsv(rows: VariableEntryDto[]): string {
  return toCsv(
    ['Employee', 'Code', 'Type', 'Payout month', 'Amount', 'Basis', 'Status', 'Note'],
    rows.map((r) => [
      r.employeeName,
      r.employeeCode,
      r.subType,
      r.periodMonth,
      r.amount,
      r.basis,
      VARIABLE_STATUS_LABEL[r.status],
      r.rejectionReason ?? r.description,
    ]),
  )
}

export function bonusRunsCsv(rows: BonusRunDto[]): string {
  return toCsv(
    ['Run', 'Type', 'Payout month', 'Calculation', 'Value', 'Employees', 'Total', 'Status'],
    rows.map((r) => [
      r.name,
      r.bonusType,
      r.payoutMonth,
      BONUS_CALC_LABEL[r.calcMode],
      r.value,
      r.employees,
      r.total,
      VARIABLE_STATUS_LABEL[r.status],
    ]),
  )
}

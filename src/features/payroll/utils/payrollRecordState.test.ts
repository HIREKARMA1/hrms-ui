import { describe, expect, it } from 'vitest'

import type { EmployeeMonthRow, EmployeeMonthSummary } from '../types/payslipRecords'
import type { StructureLine } from '../types/salaryStructure'
import {
  employeePayrollCsv,
  filterRecords,
  payrollFlowSteps,
  payslipTableRows,
  processPreview,
  recordFilterFromPaymentStatus,
} from './payrollRecordState'

function line(code: string, type: StructureLine['type'], amount: number): StructureLine {
  return {
    componentId: code,
    code,
    name: code,
    type,
    calcMode: 'FIXED',
    percentOfCode: null,
    percent: null,
    amount,
    slabs: null,
  }
}

const structure = {
  monthlyCtc: 30000,
  flags: { pfApplicable: true, esiApplicable: false, professionalTaxApplicable: true },
  lines: [
    line('BASIC', 'EARNING', 15000),
    line('HRA', 'EARNING', 6000),
    line('SPECIAL_ALLOWANCE', 'EARNING', 9000),
    line('PF_EMPLOYEE', 'DEDUCTION', 1800),
    line('PT', 'DEDUCTION', 200),
  ],
}

function row(overrides: Partial<EmployeeMonthRow>): EmployeeMonthRow {
  return {
    employeeId: 'e1',
    employeeCode: 'HK001',
    name: 'Satya Sahu',
    designation: null,
    department: 'Engineering',
    structure: null,
    payslip: null,
    draft: null,
    expected: null,
    suggestedLop: { days: 0, dates: [] },
    slipState: 'NOT_GENERATED',
    salaryState: 'PENDING',
    nextStep: 'PROCESS',
    ...overrides,
  }
}

const payslip = (amountPaid: number, net = 19609): NonNullable<EmployeeMonthRow['payslip']> => ({
  id: 'p1',
  cycleDay: 1,
  gross: 21000,
  net,
  lopDays: 0,
  workingDays: 30,
  payableDays: 30,
  amountPaid,
  balance: net - amountPaid,
  salaryPaymentStatus: amountPaid >= net ? 'SENT' : 'PENDING',
  salarySentAt: null,
  epfStatus: 'PENDING',
  esiStatus: 'NOT_APPLICABLE',
  publishedRevisionNo: 1,
})

describe('processPreview', () => {
  it('prorates every structure line by payable days over 30', () => {
    const p = processPreview(structure, { lopDays: 3, overtimeAmount: 0, otherEarning: 0, otherDeduction: 0 })!
    expect(p.payableDays).toBe(27)
    expect(p.grossFull).toBe(30000)
    expect(p.grossAfterLop).toBe(27000)
    expect(p.lopDeduction).toBe(3000)
    expect(p.totalDeductions).toBe(1800)
    expect(p.net).toBe(25200)
  })

  it('adds overtime and other amounts without proration', () => {
    const p = processPreview(structure, { lopDays: 0, overtimeAmount: 500, otherEarning: 250, otherDeduction: 100 })!
    expect(p.gross).toBe(30750)
    expect(p.totalDeductions).toBe(2100)
    expect(p.net).toBe(28650)
    expect(p.lopDeduction).toBe(0)
  })

  it('returns null without a structure', () => {
    expect(processPreview(undefined, { lopDays: 0, overtimeAmount: 0, otherEarning: 0, otherDeduction: 0 })).toBeNull()
  })
})

describe('filterRecords', () => {
  const rows = [
    row({ employeeId: 'a', name: 'Asha', department: 'Sales' }),
    row({ employeeId: 'b', name: 'Satya', slipState: 'OUTDATED', payslip: payslip(18719), salaryState: 'PARTIAL' }),
    row({ employeeId: 'c', name: 'Ravi', slipState: 'GENERATED', payslip: payslip(19609), salaryState: 'PAID' }),
  ]

  it('filters by search, department and status', () => {
    const base = { search: '', department: 'all', status: 'all' as const }
    expect(filterRecords(rows, { ...base, search: 'sat' }).map((r) => r.employeeId)).toEqual(['b'])
    expect(filterRecords(rows, { ...base, department: 'Sales' }).map((r) => r.employeeId)).toEqual(['a'])
    expect(filterRecords(rows, { ...base, status: 'salary-pending' }).map((r) => r.employeeId)).toEqual(['b'])
    expect(filterRecords(rows, { ...base, status: 'salary-paid' }).map((r) => r.employeeId)).toEqual(['c'])
    expect(filterRecords(rows, { ...base, status: 'not-generated' }).map((r) => r.employeeId)).toEqual(['a'])
  })

  it('maps the legacy status deep link', () => {
    expect(recordFilterFromPaymentStatus('Paid')).toBe('salary-paid')
    expect(recordFilterFromPaymentStatus('Pending')).toBe('salary-pending')
    expect(recordFilterFromPaymentStatus(null)).toBe('all')
  })

  it('exports a CSV row per employee', () => {
    const csv = employeePayrollCsv(rows).split('\n')
    expect(csv).toHaveLength(4)
    expect(csv[2]).toContain('Satya')
    expect(csv[2]).toContain('890')
  })
})

describe('payrollFlowSteps', () => {
  it('counts payable employees and progress per step', () => {
    const summary: EmployeeMonthSummary = {
      employees: 3,
      processed: 2,
      paid: 1,
      epfApplicable: 2,
      epfSent: 0,
      epfPending: 2,
      outdated: 1,
      netPayout: 39218,
      amountPaid: 38328,
    }
    const rows = [
      row({ employeeId: 'a' }),
      row({ employeeId: 'b', slipState: 'OUTDATED', payslip: payslip(18719) }),
      row({ employeeId: 'c', slipState: 'GENERATED', payslip: payslip(19609) }),
    ]
    const steps = payrollFlowSteps(summary, rows)
    expect(steps.map((s) => `${s.done}/${s.total}`)).toEqual(['1/2', '2/2', '1/2', '1/2', '0/2'])
  })
})

describe('payslipTableRows', () => {
  it('keeps the template rows and totals', () => {
    const t = payslipTableRows(
      [
        { code: 'BASIC', name: 'Basic', amount: 15000 },
        { code: 'HRA', name: 'House rent', amount: 6000 },
        { code: 'OVERTIME', name: 'Overtime', amount: 500 },
      ],
      [
        { code: 'PF_EMPLOYEE', name: 'PF', amount: 1800 },
        { code: 'EXCESS_RECOVERY', name: 'Excess paid recovery (Nov 2026)', amount: 890 },
      ],
    )
    expect(t.earningRows.map((r) => r.label)).toEqual(['Basic Salary', 'HRA', 'Overtime', 'Other earning'])
    expect(t.totalEarnings).toBe(21500)
    expect(t.deductionRows.map((r) => r.label)).toEqual([
      'Provident Fund (PF)',
      'ESI',
      'Professional tax',
      'Excess paid recovery (Nov 2026)',
      'Other deduction',
    ])
    expect(t.totalDeductions).toBe(2690)
  })
})

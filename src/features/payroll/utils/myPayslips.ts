import type { MyPayslipDto, SalaryState } from '../types/payslipRecords'

export const MY_SALARY_LABEL: Record<SalaryState, string> = {
  PENDING: 'Pending',
  PARTIAL: 'Partly paid',
  PAID: 'Paid',
  OVERPAID: 'Paid',
}

function dateLabel(iso: string) {
  const d = new Date(iso)
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function paidOnLabel(slip: Pick<MyPayslipDto, 'paidOn'>) {
  return slip.paidOn ? dateLabel(slip.paidOn) : '—'
}

/** "Paid on 31 Dec 2026 by NEFT · State Bank of India" or the pending equivalent. */
export function paidLine(slip: Pick<MyPayslipDto, 'paidOn' | 'paymentMode' | 'bankLabel' | 'salaryState'>) {
  if (!slip.paidOn || slip.salaryState === 'PENDING') return 'Salary payment is being processed'
  const by = slip.paymentMode ? ` by ${slip.paymentMode}` : ''
  const bank = slip.bankLabel ? ` · ${slip.bankLabel.split(' · ')[0]}` : ''
  return `Paid on ${dateLabel(slip.paidOn)}${by}${bank}`
}

/** Newest unread slip, else the slip for the selected payroll month. */
export function featuredPayslip(items: MyPayslipDto[], payrollMonth: string) {
  const [year, month] = payrollMonth.split('-').map(Number)
  return items.find((s) => s.isNew) ?? items.find((s) => s.year === year && s.month === month) ?? null
}

export function payslipYears(items: MyPayslipDto[], fallbackYear: number) {
  const years = new Set(items.map((s) => s.year))
  years.add(fallbackYear)
  return [...years].sort((a, b) => b - a)
}

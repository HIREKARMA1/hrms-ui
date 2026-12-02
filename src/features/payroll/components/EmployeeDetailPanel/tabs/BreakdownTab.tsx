/**
 * Earnings/deductions from the live payslip when available; otherwise structure preview.
 */

import { useEmployeeMonthPayslip } from '../../../hooks/useEmployeeMonthPayslip'
import type { EmployeeWithComputed } from '../../../types/payroll'
import { formatCurrency } from '../../../utils/formatCurrency'
import { EmployeePayrollBreakdown } from '../../shared/EmployeePayrollBreakdown'

type BreakdownTabProps = {
  employee: EmployeeWithComputed
}

export function BreakdownTab({ employee }: BreakdownTabProps) {
  const { payslip, query } = useEmployeeMonthPayslip(employee.id)

  if (query.isLoading) {
    return <p className="text-sm text-hrms-text-secondary">Loading payslip breakdown…</p>
  }

  if (!payslip) {
    return (
      <div className="space-y-4 text-sm">
        <p className="rounded-lg bg-hrms-muted-bg px-3 py-2 text-hrms-text-secondary">
          Salary slip not generated for this month yet. Figures below are from the salary structure
          preview only.
        </p>
        <div className="grid grid-cols-1 gap-3 rounded-xl bg-hrms-page p-4 min-[380px]:grid-cols-3">
          <SummaryTile label="Gross (preview)" value={employee.gross} tone="navy" />
          <SummaryTile label="Deductions (preview)" value={employee.totalDeductions} tone="danger" />
          <SummaryTile label="Net (preview)" value={employee.netPay} tone="success" />
        </div>
        <EmployeePayrollBreakdown employee={employee} />
      </div>
    )
  }

  const earnings = payslip.earnings ?? []
  const deductions = payslip.deductions ?? []

  return (
    <div className="space-y-5 text-sm">
      <div className="grid grid-cols-1 gap-3 rounded-xl bg-hrms-page p-4 min-[380px]:grid-cols-3">
        <SummaryTile label="Gross" value={Number(payslip.gross)} tone="navy" />
        <SummaryTile
          label="Deductions"
          value={deductions.reduce((s, d) => s + Number(d.amount ?? 0), 0)}
          tone="danger"
        />
        <SummaryTile label="Net pay" value={Number(payslip.net)} tone="success" />
      </div>
      <p className="text-xs text-hrms-text-muted">
        Cycle {payslip.cycleDay} · LOP {Number(payslip.lopDays ?? 0)} · Payable days{' '}
        {Number(payslip.payableDays ?? 0)}
      </p>
      <LineList title="Earnings" rows={earnings} />
      <LineList title="Deductions" rows={deductions} />
    </div>
  )
}

function LineList({
  title,
  rows,
}: {
  title: string
  rows: Array<{ code?: string; name?: string; amount?: number }>
}) {
  return (
    <div>
      <p className="mb-2 font-semibold text-hrms-navy">{title}</p>
      <ul className="space-y-1.5">
        {rows.length === 0 ? (
          <li className="text-hrms-text-muted">None</li>
        ) : (
          rows.map((row, index) => (
            <li key={`${row.code ?? row.name}-${index}`} className="flex justify-between gap-3">
              <span className="text-hrms-text-secondary">{row.name || row.code || 'Line'}</span>
              <span className="tabular-nums font-medium text-hrms-navy">
                {formatCurrency(Number(row.amount ?? 0))}
              </span>
            </li>
          ))
        )}
      </ul>
    </div>
  )
}

function SummaryTile({
  label,
  value,
  tone,
}: {
  label: string
  value: number
  tone: 'navy' | 'danger' | 'success'
}) {
  const highlighted = tone === 'success'
  return (
    <div className={highlighted ? 'min-w-0 rounded-lg bg-hrms-lavender px-3 py-2' : 'min-w-0'}>
      <p className="text-sm text-hrms-text-secondary">{label}</p>
      <p
        className={`tabular-nums ${
          highlighted
            ? 'text-xl font-bold text-hrms-navy'
            : tone === 'danger'
              ? 'font-semibold text-hrms-danger'
              : 'font-semibold text-hrms-navy'
        }`}
      >
        {formatCurrency(value)}
      </p>
    </div>
  )
}

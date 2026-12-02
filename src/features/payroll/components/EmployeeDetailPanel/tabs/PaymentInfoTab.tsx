/**
 * Payment / statutory status from the live payslip for the selected month.
 */

import type { ReactNode } from 'react'

import { useEmployeeMonthPayslip } from '../../../hooks/useEmployeeMonthPayslip'
import type { EmployeeWithComputed } from '../../../types/payroll'
import { formatCurrency } from '../../../utils/formatCurrency'
import { formatDate } from '../../../utils/formatDate'

type PaymentInfoTabProps = {
  employee: EmployeeWithComputed
}

function pretty(status: string) {
  return status.replace(/_/g, ' ')
}

export function PaymentInfoTab({ employee }: PaymentInfoTabProps) {
  const { payslip, query, payrollMonth } = useEmployeeMonthPayslip(employee.id)

  if (query.isLoading) {
    return <p className="text-sm text-hrms-text-secondary">Loading payment info…</p>
  }

  if (!payslip) {
    return (
      <p className="rounded-lg bg-hrms-muted-bg px-3 py-2 text-sm text-hrms-text-secondary">
        No salary slip for {payrollMonth}. Generate one from the actions below to record payment
        status.
      </p>
    )
  }

  return (
    <div className="space-y-5 text-sm">
      <dl className="grid min-w-0 gap-3 sm:grid-cols-2">
        <Field label="Employee code" value={employee.employeeCode || employee.id} />
        <Field label="Period" value={`${payslip.month}/${payslip.year} · Cycle ${payslip.cycleDay}`} />
        <Field label="Salary status" value={pretty(payslip.salaryPaymentStatus)} />
        <Field
          label="Paid on"
          value={
            payslip.salarySentAt
              ? formatDate(String(payslip.salarySentAt).slice(0, 10))
              : '—'
          }
        />
        <Field label="EPF status" value={pretty(payslip.epfStatus)} />
        <Field label="ESI status" value={pretty(payslip.esiStatus)} />
        <Field label="Gross" value={formatCurrency(Number(payslip.gross))} />
        <Field label="Net pay" value={formatCurrency(Number(payslip.net))} />
      </dl>
      <ol className="space-y-2 border-l border-hrms-border pl-4 text-hrms-text-secondary">
        <li className={payslip.id ? 'text-hrms-success' : ''}>
          Slip generated {payslip.id ? '✓' : ''}
        </li>
        <li className={payslip.salaryPaymentStatus === 'SENT' ? 'text-hrms-success' : ''}>
          Salary marked paid {payslip.salaryPaymentStatus === 'SENT' ? '✓' : ''}
        </li>
        <li
          className={
            payslip.epfStatus === 'SENT' || payslip.epfStatus === 'SETTLED'
              ? 'text-hrms-success'
              : ''
          }
        >
          EPF recorded {payslip.epfStatus === 'SENT' || payslip.epfStatus === 'SETTLED' ? '✓' : ''}
        </li>
      </ol>
    </div>
  )
}

function Field({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-hrms-text-muted">{label}</dt>
      <dd className="mt-0.5 break-words font-medium text-hrms-navy">{value}</dd>
    </div>
  )
}

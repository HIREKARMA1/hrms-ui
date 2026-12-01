/**
 * Prior payslips for one employee from GET /payroll/payslips.
 */

import { useListPayslipsQuery } from '../../../api/payrollApi'
import type { EmployeeWithComputed } from '../../../types/payroll'
import { formatCurrency } from '../../../utils/formatCurrency'
import { formatDate } from '../../../utils/formatDate'
import type { PayslipApiRow } from '../../../hooks/useEmployeeMonthPayslip'

type HistoryTabProps = {
  employee: EmployeeWithComputed
}

export function HistoryTab({ employee }: HistoryTabProps) {
  const query = useListPayslipsQuery({
    employeeId: employee.id,
    page: 1,
    limit: 24,
  })
  const items = (query.data?.items as PayslipApiRow[] | undefined) ?? []

  if (query.isLoading) {
    return <p className="text-sm text-hrms-text-secondary">Loading history…</p>
  }

  if (query.isError) {
    return <p className="text-sm text-rose-600">Could not load payslip history.</p>
  }

  if (items.length === 0) {
    return (
      <p className="rounded-lg bg-hrms-muted-bg px-3 py-2 text-sm text-hrms-text-secondary">
        No salary slips on record for this employee yet.
      </p>
    )
  }

  return (
    <ul className="space-y-3 text-sm">
      {items.map((item) => (
        <li key={item.id} className="rounded-xl border border-hrms-border px-4 py-3">
          <div className="flex min-w-0 items-center justify-between gap-3">
            <span className="min-w-0 font-semibold text-hrms-navy">
              {String(item.month).padStart(2, '0')}/{item.year} · Cycle {item.cycleDay}
            </span>
            <span className="shrink-0 text-xs font-medium uppercase tracking-wide text-hrms-text-secondary">
              {item.salaryPaymentStatus}
            </span>
          </div>
          <p className="mt-2 break-words text-hrms-text-secondary">
            <span className="tabular-nums">{formatCurrency(Number(item.net))}</span>
            {item.salarySentAt
              ? ` · Paid ${formatDate(String(item.salarySentAt).slice(0, 10))}`
              : ' · Not marked paid'}
          </p>
          <p className="mt-1 text-xs text-hrms-text-muted">
            EPF {item.epfStatus} · ESI {item.esiStatus}
          </p>
        </li>
      ))}
    </ul>
  )
}

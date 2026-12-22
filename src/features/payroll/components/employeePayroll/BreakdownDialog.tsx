import { Button } from '@/components/ui/button'

import { useGetPayslipQuery } from '../../api/payrollApi'
import type { EmployeeMonthRow, PayslipLine } from '../../types/payslipRecords'
import type { SalaryStructure } from '../../types/salaryStructure'
import { formatCurrency } from '../../utils/formatCurrency'
import { formatDate } from '../../utils/formatDate'
import {
  monthLabel,
  payslipTableRows,
  processPreview,
  round2,
  type PayslipTableRow,
} from '../../utils/payrollRecordState'
import { Notice, RecordDialog } from './RecordDialog'

function Column({
  title,
  tone,
  rows,
}: {
  title: string
  tone: string
  rows: PayslipTableRow[]
}) {
  const total = round2(rows.reduce((s, r) => s + r.amount, 0))
  return (
    <section className="rounded-xl border border-hrms-border p-3">
      <h3 className={`mb-2 text-[11px] font-bold tracking-wide uppercase ${tone}`}>{title}</h3>
      <ul className="divide-y divide-hrms-border/60">
        {rows.map((row, index) => (
          <li key={`${row.label}-${index}`} className="flex justify-between gap-3 py-1.5">
            <span className="text-hrms-text-secondary">{row.label}</span>
            <span className="font-medium tabular-nums">{formatCurrency(row.amount)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-1 flex justify-between border-t border-hrms-border pt-2 font-semibold text-hrms-navy">
        <span>Total</span>
        <span className="tabular-nums">{formatCurrency(total)}</span>
      </p>
    </section>
  )
}

function employerRows(lines: PayslipLine[]): PayslipTableRow[] {
  return lines.map((l) => ({ label: l.name ?? l.code ?? '—', amount: Number(l.amount ?? 0) }))
}

export function BreakdownDialog({
  row,
  year,
  month,
  structure,
  onClose,
}: {
  row: EmployeeMonthRow
  year: number
  month: number
  structure: SalaryStructure | undefined
  onClose: () => void
}) {
  const slipId = row.payslip?.id
  const detail = useGetPayslipQuery(slipId ?? '', { skip: !slipId })
  const data = detail.data
  const preview = slipId
    ? null
    : processPreview(structure, {
        lopDays: row.suggestedLop.days,
        overtimeAmount: 0,
        otherEarning: 0,
        otherDeduction: 0,
      })

  const toLines = (rows: Array<{ code: string; name: string; payable: number }>) =>
    rows.map((r) => ({ code: r.code, name: r.name, amount: r.payable }))
  const earnings = data?.earnings ?? (preview ? toLines(preview.earnings) : [])
  const deductions = data?.deductions ?? (preview ? toLines(preview.deductions) : [])
  const employer = data?.employerContributions ?? (preview ? toLines(preview.employer) : [])
  const table = payslipTableRows(earnings, deductions)
  const workingDays = data?.workingDays ?? preview?.workingDays ?? 30
  const payableDays = data?.payableDays ?? preview?.payableDays ?? 30
  const lopDays = data?.lopDays ?? preview?.lopDays ?? 0
  const net = data?.net ?? preview?.net ?? 0
  const version = row.structure
    ? `v${row.structure.versionNo}${row.structure.effectiveFrom ? ` · from ${formatDate(row.structure.effectiveFrom)}` : ''}`
    : '—'

  return (
    <RecordDialog
      title={`Salary breakdown · ${row.name}`}
      description={`${row.employeeCode} · ${monthLabel(year, month, true)}`}
      size="lg"
      onClose={onClose}
      footer={
        <div className="flex justify-end">
          <Button type="button" onClick={onClose}>
            Close
          </Button>
        </div>
      }
    >
      {slipId && detail.isLoading ? (
        <p className="text-hrms-text-secondary">Loading breakdown…</p>
      ) : !slipId && !preview ? (
        <Notice tone="warning">
          No slip yet and no salary structure in effect for this month.
        </Notice>
      ) : (
        <div className="space-y-4">
          {!slipId ? (
            <Notice tone="warning">
              Slip not generated yet. This is a preview using LOP from approved leave.
            </Notice>
          ) : null}
          {data?.draft ? (
            <Notice tone="warning">
              Showing the published slip. Revision {data.draft.revisionNo} (net{' '}
              {formatCurrency(data.draft.net)}) is still a draft.
            </Notice>
          ) : null}
          <div className="grid gap-3 sm:grid-cols-4">
            {[
              ['Calendar days', String(workingDays)],
              ['Paid days', String(payableDays)],
              ['Unpaid leave (LOP)', String(lopDays)],
              ['Structure', version],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl bg-hrms-muted-bg px-3 py-2.5">
                <p className="text-xs text-hrms-text-secondary">{label}</p>
                <p className="mt-0.5 font-bold text-hrms-navy">{value}</p>
              </div>
            ))}
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            <Column title="Earnings" tone="text-hrms-primary" rows={table.earningRows} />
            <Column title="Deductions" tone="text-amber-700" rows={table.deductionRows} />
            <Column
              title="Employer contributions"
              tone="text-indigo-600"
              rows={employerRows(employer)}
            />
          </div>
          <div className="flex items-center justify-between rounded-xl bg-emerald-100/70 px-4 py-3">
            <span className="font-semibold text-hrms-navy">Net pay</span>
            <span className="text-xl font-bold tabular-nums text-hrms-navy">
              {formatCurrency(net)}
            </span>
          </div>
        </div>
      )}
    </RecordDialog>
  )
}

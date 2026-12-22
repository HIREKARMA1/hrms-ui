import { cn } from '@/lib/utils'

import type { EmployeeMonthRow, EmployeeMonthSummary } from '../../types/payslipRecords'
import { formatCurrency } from '../../utils/formatCurrency'
import { payrollFlowSteps } from '../../utils/payrollRecordState'

function SummaryCard({
  label,
  value,
  hint,
  tone = 'default',
}: {
  label: string
  value: string
  hint: string
  tone?: 'default' | 'success' | 'warning'
}) {
  return (
    <div className="rounded-2xl border border-hrms-border bg-white px-4 py-3">
      <p className="text-xs text-hrms-text-secondary">{label}</p>
      <p
        className={cn(
          'mt-1 text-2xl font-bold tabular-nums',
          tone === 'success' && 'text-hrms-primary',
          tone === 'warning' && 'text-amber-700',
          tone === 'default' && 'text-hrms-navy',
        )}
      >
        {value}
      </p>
      <p className="mt-0.5 text-xs text-hrms-text-muted">{hint}</p>
    </div>
  )
}

export function PayrollSummaryRow({
  summary,
  monthShort,
}: {
  summary: EmployeeMonthSummary
  monthShort: string
}) {
  const ratioTone = (done: number, total: number) =>
    total > 0 && done >= total ? 'success' : done > 0 ? 'warning' : 'default'
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
      <SummaryCard label="Employees" value={String(summary.employees)} hint="In this month" />
      <SummaryCard
        label="Processed"
        value={`${summary.processed} / ${summary.employees}`}
        hint={summary.outdated ? `${summary.outdated} slip(s) outdated` : 'Slips generated'}
        tone={ratioTone(summary.processed, summary.employees)}
      />
      <SummaryCard
        label="Salary paid"
        value={`${summary.paid} / ${summary.processed}`}
        hint="Credited by bank transfer"
        tone={ratioTone(summary.paid, summary.processed)}
      />
      <SummaryCard
        label="EPF sent"
        value={`${summary.epfSent} / ${summary.epfApplicable}`}
        hint={summary.epfPending ? `${summary.epfPending} still pending` : 'All sent'}
        tone={ratioTone(summary.epfSent, summary.epfApplicable)}
      />
      <SummaryCard label="Net payout" value={formatCurrency(summary.netPayout)} hint={monthShort} />
    </div>
  )
}

export function PayrollFlowStrip({
  summary,
  rows,
  monthShort,
}: {
  summary: EmployeeMonthSummary
  rows: EmployeeMonthRow[]
  monthShort: string
}) {
  const steps = payrollFlowSteps(summary, rows)
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-hrms-border bg-white px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
      <p className="text-sm font-semibold text-hrms-navy">Payroll flow for {monthShort}</p>
      <ol className="flex flex-wrap items-center gap-x-5 gap-y-2">
        {steps.map((step, index) => {
          const complete = step.total > 0 && step.done >= step.total
          const started = step.done > 0
          return (
            <li key={step.id} className="flex items-center gap-2 text-xs">
              <span
                className={cn(
                  'flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-semibold',
                  complete
                    ? 'bg-hrms-primary text-white'
                    : started
                      ? 'bg-hrms-lavender text-hrms-primary'
                      : 'bg-slate-100 text-hrms-text-muted',
                )}
              >
                {index + 1}
              </span>
              <span
                className={cn(
                  'font-medium',
                  complete || started ? 'text-hrms-navy' : 'text-hrms-text-muted',
                )}
              >
                {step.label}
              </span>
              {step.total > 0 ? (
                <span className="text-hrms-text-muted tabular-nums">
                  {step.done}/{step.total}
                </span>
              ) : null}
            </li>
          )
        })}
      </ol>
    </div>
  )
}

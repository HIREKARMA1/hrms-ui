import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import { useGetSalaryTimelineQuery } from '../../api/payrollApi'
import type { EmployeeMonthRow, PayrollActivityAction } from '../../types/payslipRecords'
import { formatCurrency } from '../../utils/formatCurrency'
import { formatActivityTime, monthLabel } from '../../utils/payrollRecordState'
import { RecordDialog } from './RecordDialog'
import { EpfPill, SalaryPill } from './RecordPills'

const DOT: Record<PayrollActivityAction, string> = {
  LOP_UPDATED: 'bg-amber-600',
  SLIP_GENERATED: 'bg-blue-600',
  REVISION_DRAFTED: 'bg-amber-500',
  REVISION_PUBLISHED: 'bg-blue-600',
  SALARY_PAID: 'bg-emerald-600',
  ADJUSTMENT_PAID: 'bg-emerald-600',
  EPF_SENT: 'bg-teal-600',
  NOTIFIED: 'bg-violet-600',
  DOWNLOADED: 'bg-slate-500',
}

export function SalaryHistoryDialog({
  row,
  onClose,
  onViewPayslip,
}: {
  row: EmployeeMonthRow
  onClose: () => void
  onViewPayslip: (payslipId: string) => void
}) {
  const timeline = useGetSalaryTimelineQuery(row.employeeId)
  const months = timeline.data?.months ?? []
  const activity = timeline.data?.activity ?? []

  return (
    <RecordDialog
      title={`Payroll history · ${row.name}`}
      description={row.employeeCode}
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
      {timeline.isLoading ? (
        <p className="text-hrms-text-secondary">Loading history…</p>
      ) : timeline.isError ? (
        <p className="text-rose-600">Could not load salary history.</p>
      ) : (
        <div className="space-y-5">
          <section>
            <h3 className="mb-2 font-semibold text-hrms-navy">Payroll history</h3>
            {months.length === 0 ? (
              <p className="rounded-lg bg-hrms-muted-bg px-3 py-2 text-hrms-text-secondary">
                No salary slips for this employee yet.
              </p>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-hrms-border">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead className="bg-hrms-muted-bg text-[11px] font-semibold tracking-wide text-hrms-text-secondary uppercase">
                    <tr>
                      <th className="px-3 py-2">Month</th>
                      <th className="px-3 py-2 text-right">Gross</th>
                      <th className="px-3 py-2 text-right">LOP</th>
                      <th className="px-3 py-2 text-right">Net</th>
                      <th className="px-3 py-2">Salary</th>
                      <th className="px-3 py-2">EPF</th>
                      <th className="px-3 py-2">Slip</th>
                    </tr>
                  </thead>
                  <tbody>
                    {months.map((m) => (
                      <tr key={m.id} className="border-t border-hrms-border/60">
                        <td className="px-3 py-2.5 text-hrms-navy">
                          {monthLabel(m.year, m.month, true)}
                          {m.publishedRevisionNo > 1 ? (
                            <span className="ml-1 text-xs text-hrms-text-muted">
                              · rev {m.publishedRevisionNo}
                            </span>
                          ) : null}
                        </td>
                        <td className="px-3 py-2.5 text-right tabular-nums">
                          {formatCurrency(m.gross)}
                        </td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{m.lopDays}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">
                          {formatCurrency(m.net)}
                        </td>
                        <td className="px-3 py-2.5">
                          <SalaryPill state={m.salaryState} amountPaid={m.amountPaid} />
                        </td>
                        <td className="px-3 py-2.5">
                          <EpfPill status={m.epfStatus} />
                        </td>
                        <td className="px-3 py-2.5">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => onViewPayslip(m.id)}
                          >
                            View
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section>
            <h3 className="mb-2 font-semibold text-hrms-navy">Activity log</h3>
            {activity.length === 0 ? (
              <p className="text-hrms-text-secondary">No activity recorded yet.</p>
            ) : (
              <ul className="divide-y divide-hrms-border/60 border-t border-hrms-border/60">
                {activity.map((a) => (
                  <li key={a.id} className="flex items-start justify-between gap-3 py-2.5">
                    <div className="flex items-start gap-2.5">
                      <span
                        className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', DOT[a.action])}
                        aria-hidden
                      />
                      <div>
                        <p className="font-semibold text-hrms-navy">{a.detail ?? a.action}</p>
                        <p className="text-xs text-hrms-text-muted">
                          By {a.byName ?? 'System'}
                          {a.year && a.month ? ` · ${monthLabel(a.year, a.month, true)}` : ''}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 text-xs text-hrms-text-muted">
                      {formatActivityTime(a.at)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </RecordDialog>
  )
}

/**
 * Bonus runs table: run, payout month, employees, total, status.
 * Draft rows: Edit / Submit / Delete. Pending rows: Reject / Approve.
 */

import type { BonusRunDto } from '../../types/variablePay'
import { formatCurrency } from '../../utils/formatCurrency'
import { formatMonth } from '../../utils/formatMonth'
import { BONUS_CALC_LABEL } from '../../utils/variablePayView'
import { ApproveRowButton, RejectRowButton } from '../shared/PayrollRowActions'
import { PayrollTableColGroup } from '../shared/PayrollTableColGroup'
import {
  PAYROLL_TABLE_CLASS_WIDE,
  PAYROLL_TABLE_WIDTHS,
  payrollTdClass,
  payrollThClass,
  payrollTheadClass,
  payrollTrClass,
} from '../shared/payrollTableLayout'
import { VariableStatusPill } from './VariableStatusPill'

type Props = {
  rows: BonusRunDto[]
  busyId: string | null
  onEdit: (run: BonusRunDto) => void
  onSubmit: (run: BonusRunDto) => void
  onDelete: (run: BonusRunDto) => void
  onApprove: (run: BonusRunDto) => void
  onReject: (run: BonusRunDto) => void
}

function calcText(run: BonusRunDto): string {
  return run.calcMode === 'FIXED'
    ? `${BONUS_CALC_LABEL.FIXED} · ${formatCurrency(run.value)}`
    : `${run.value}${BONUS_CALC_LABEL[run.calcMode]}`
}

const LINK =
  'inline-flex h-8 items-center rounded-lg px-3 text-sm font-medium text-hrms-primary hover:bg-hrms-lavender disabled:opacity-50'

export function BonusRunsTable({ rows, busyId, onEdit, onSubmit, onDelete, onApprove, onReject }: Props) {
  return (
    <table className={PAYROLL_TABLE_CLASS_WIDE}>
      <PayrollTableColGroup widths={PAYROLL_TABLE_WIDTHS.bonusRuns} />
      <thead className={payrollTheadClass}>
        <tr>
          <th className={payrollThClass('text')}>Run</th>
          <th className={payrollThClass('text')}>Payout month</th>
          <th className={payrollThClass('money')}>Employees</th>
          <th className={payrollThClass('money')}>Total</th>
          <th className={payrollThClass('text')}>Status</th>
          <th className={payrollThClass('actions')}>Actions</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((run) => {
          const busy = busyId === run.id
          return (
            <tr key={run.id} className={payrollTrClass}>
              <td className={payrollTdClass('text', true)} title={run.name}>
                <p className="truncate font-medium text-hrms-navy">{run.name}</p>
                <p className="truncate text-xs text-hrms-text-muted">
                  {run.bonusType} · {calcText(run)}
                </p>
              </td>
              <td className={payrollTdClass('text', false, 'secondary')}>{formatMonth(run.payoutMonth)}</td>
              <td className={payrollTdClass('money', false, 'secondary')}>{run.employees}</td>
              <td className={payrollTdClass('money', false, 'keyMoney')}>{formatCurrency(run.total)}</td>
              <td className={payrollTdClass('text')}>
                <VariableStatusPill status={run.status} title={run.rejectionReason} />
              </td>
              <td className={payrollTdClass('actions')}>
                {run.status === 'DRAFT' ? (
                  <div className="flex justify-end gap-1">
                    <button type="button" className={LINK} disabled={busy} onClick={() => onEdit(run)}>
                      Edit
                    </button>
                    <RejectRowButton disabled={busy} onClick={() => onDelete(run)}>
                      Delete
                    </RejectRowButton>
                    <ApproveRowButton disabled={busy} onClick={() => onSubmit(run)}>
                      Submit
                    </ApproveRowButton>
                  </div>
                ) : run.status === 'PENDING' ? (
                  <div className="flex justify-end gap-1">
                    <RejectRowButton disabled={busy} onClick={() => onReject(run)} />
                    <ApproveRowButton disabled={busy} onClick={() => onApprove(run)} />
                  </div>
                ) : (
                  <span className="text-xs text-hrms-text-muted">
                    {run.reviewedByName ? `by ${run.reviewedByName}` : '—'}
                  </span>
                )}
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

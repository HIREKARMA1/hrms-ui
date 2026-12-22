/**
 * Incentive entries table (Employee, Type, Month, Amount, Basis, Status).
 */

import type { VariableEntryDto } from '../../types/variablePay'
import { formatCurrency } from '../../utils/formatCurrency'
import { formatMonth } from '../../utils/formatMonth'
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
  rows: VariableEntryDto[]
  busyId: string | null
  onApprove: (row: VariableEntryDto) => void
  onReject: (row: VariableEntryDto) => void
}

export function IncentivesTable({ rows, busyId, onApprove, onReject }: Props) {
  return (
    <table className={PAYROLL_TABLE_CLASS_WIDE}>
      <PayrollTableColGroup widths={PAYROLL_TABLE_WIDTHS.incentives} />
      <thead className={payrollTheadClass}>
        <tr>
          <th className={payrollThClass('text')}>Employee</th>
          <th className={payrollThClass('text')}>Type</th>
          <th className={payrollThClass('text')}>Month</th>
          <th className={payrollThClass('money')}>Amount</th>
          <th className={payrollThClass('text')}>Basis</th>
          <th className={payrollThClass('text')}>Status</th>
          <th className={payrollThClass('actions')}>Actions</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.id} className={payrollTrClass}>
            <td className={payrollTdClass('text', true)} title={row.employeeName}>
              <p className="truncate font-medium text-hrms-navy">{row.employeeName}</p>
              <p className="truncate text-xs text-hrms-text-muted">{row.employeeCode}</p>
            </td>
            <td className={payrollTdClass('text', true, 'secondary')} title={row.subType ?? ''}>
              {row.subType ?? 'Incentive'}
            </td>
            <td className={payrollTdClass('text', false, 'secondary')}>{formatMonth(row.periodMonth)}</td>
            <td className={payrollTdClass('money', false, 'keyMoney')}>{formatCurrency(row.amount)}</td>
            <td
              className={payrollTdClass('text', true, 'secondary')}
              title={[row.basis, row.description].filter(Boolean).join(' — ')}
            >
              {row.basis || row.description || '—'}
            </td>
            <td className={payrollTdClass('text')}>
              <VariableStatusPill status={row.status} title={row.rejectionReason} />
            </td>
            <td className={payrollTdClass('actions')}>
              {row.status === 'PENDING' ? (
                <div className="flex justify-end gap-1">
                  <RejectRowButton disabled={busyId === row.id} onClick={() => onReject(row)} />
                  <ApproveRowButton disabled={busyId === row.id} onClick={() => onApprove(row)} />
                </div>
              ) : (
                <span className="text-hrms-text-muted">—</span>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

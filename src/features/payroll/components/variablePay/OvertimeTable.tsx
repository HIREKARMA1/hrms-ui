/**
 * Overtime entries table (Employee, Date, Hours, Rate, Amount, Source, Status).
 * Pending rows carry Reject / Approve on the row.
 */

import type { VariableEntryDto } from '../../types/variablePay'
import { formatCurrency } from '../../utils/formatCurrency'
import { formatDay, formatHours } from '../../utils/variablePayView'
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
import { VariableSourcePill, VariableStatusPill } from './VariableStatusPill'

type Props = {
  rows: VariableEntryDto[]
  busyId: string | null
  onApprove: (row: VariableEntryDto) => void
  onReject: (row: VariableEntryDto) => void
}

export function OvertimeTable({ rows, busyId, onApprove, onReject }: Props) {
  return (
    <table className={PAYROLL_TABLE_CLASS_WIDE}>
      <PayrollTableColGroup widths={PAYROLL_TABLE_WIDTHS.overtime} />
      <thead className={payrollTheadClass}>
        <tr>
          <th className={payrollThClass('text')}>Employee</th>
          <th className={payrollThClass('text')}>Date</th>
          <th className={payrollThClass('money')}>Hours</th>
          <th className={payrollThClass('money')}>Rate / hr</th>
          <th className={payrollThClass('money')}>Amount</th>
          <th className={payrollThClass('text')}>Source</th>
          <th className={payrollThClass('text')}>Status</th>
          <th className={payrollThClass('actions')}>Actions</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.id} className={payrollTrClass}>
            <td className={payrollTdClass('text', true)} title={row.employeeName}>
              <p className="truncate font-medium text-hrms-navy">{row.employeeName}</p>
              <p className="truncate text-xs text-hrms-text-muted">
                {row.employeeCode}
                {row.department ? ` · ${row.department}` : ''}
              </p>
            </td>
            <td className={payrollTdClass('text', false, 'secondary')}>{formatDay(row.workDate)}</td>
            <td className={payrollTdClass('money', false, 'secondary')}>
              <p>{formatHours(row.hours)}</p>
              {row.fromTime && row.toTime ? (
                <p className="text-xs text-hrms-text-muted">
                  {row.fromTime}–{row.toTime}
                </p>
              ) : null}
            </td>
            <td className={payrollTdClass('money', false, 'secondary')}>
              {row.rate != null ? formatCurrency(row.rate) : '—'}
            </td>
            <td className={payrollTdClass('money', false, 'keyMoney')}>{formatCurrency(row.amount)}</td>
            <td className={payrollTdClass('text')}>
              <VariableSourcePill source={row.source} />
            </td>
            <td className={payrollTdClass('text')}>
              <VariableStatusPill status={row.status} title={row.rejectionReason ?? row.description} />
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

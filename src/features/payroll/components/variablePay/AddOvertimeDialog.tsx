/**
 * Add overtime: employee, date, hours, rate (from the salary structure, editable),
 * amount, source and reason. Save as approved or submit for approval.
 */

import { useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getApiErrorMessage } from '@/services/api/errors'

import { useCreatePayrollVariableMutation, useGetOvertimeRateQuery } from '../../api/payrollApi'
import { usePayrollActiveEmployees } from '../../hooks/usePayrollActiveEmployees'
import type { VariableSource } from '../../types/variablePay'
import { formatCurrency } from '../../utils/formatCurrency'
import { formatMonth } from '../../utils/formatMonth'
import { monthBounds, monthParts, monthStartDate } from '../../utils/variablePayView'
import { Notice, RecordDialog } from '../employeePayroll/RecordDialog'
import { PAYROLL_DIALOG_SELECT } from '../shared/payrollUi'

type Props = {
  payrollMonth: string
  onClose: () => void
  showToast: (message: string) => void
}

const FIELD_LABEL = 'text-xs font-semibold text-hrms-navy'

export function AddOvertimeDialog({ payrollMonth, onClose, showToast }: Props) {
  const employees = usePayrollActiveEmployees()
  const bounds = monthBounds(payrollMonth)
  const [employeeId, setEmployeeId] = useState('')
  const [workDate, setWorkDate] = useState(bounds.min)
  const [hours, setHours] = useState('')
  const [rateText, setRateText] = useState<string | null>(null)
  const [amountText, setAmountText] = useState<string | null>(null)
  const [source, setSource] = useState<VariableSource>('MANUAL')
  const [reason, setReason] = useState('')
  const [create, createState] = useCreatePayrollVariableMutation()

  const workMonth = workDate.slice(0, 7) || payrollMonth
  const { year, month } = monthParts(workMonth)
  const rateQuery = useGetOvertimeRateQuery(
    { employeeId, year, month },
    { skip: !employeeId || !workDate },
  )
  const autoRate = rateQuery.data?.rate ?? null
  const rate = rateText != null ? Number(rateText) || 0 : (autoRate ?? 0)
  const hoursNum = Number(hours) || 0
  const autoAmount = Math.round(hoursNum * rate * 100) / 100
  const amount = amountText != null ? Number(amountText) || 0 : autoAmount
  const noSalary = Boolean(employeeId) && rateQuery.isSuccess && autoRate == null

  const sortedEmployees = useMemo(
    () => [...employees].sort((a, b) => a.name.localeCompare(b.name)),
    [employees],
  )

  const valid = Boolean(employeeId && workDate) && hoursNum > 0 && hoursNum <= 24 && amount > 0

  async function save(submit: 'approve' | 'pending') {
    if (!valid) return
    try {
      await create({
        employeeId,
        type: 'OVERTIME',
        periodMonth: monthStartDate(workMonth),
        workDate,
        hours: hoursNum,
        rate,
        amount,
        source,
        description: reason.trim() || null,
        submit,
      }).unwrap()
      showToast(submit === 'approve' ? 'Overtime saved as approved.' : 'Overtime sent for approval.')
      onClose()
    } catch (error) {
      showToast(getApiErrorMessage(error, 'Could not save overtime.'))
    }
  }

  const busy = createState.isLoading

  return (
    <RecordDialog
      title="Add overtime"
      description={`Paid with ${formatMonth(workMonth)} salary as Overtime amount.`}
      size="md"
      onClose={onClose}
      footer={
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" variant="outline" disabled={!valid || busy} onClick={() => void save('pending')}>
            Submit for approval
          </Button>
          <Button type="button" disabled={!valid || busy} onClick={() => void save('approve')}>
            {busy ? 'Saving…' : 'Save as approved'}
          </Button>
        </div>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Label htmlFor="ot-employee" className={FIELD_LABEL}>
            Employee
          </Label>
          <select
            id="ot-employee"
            className={`mt-1.5 ${PAYROLL_DIALOG_SELECT}`}
            value={employeeId}
            onChange={(e) => {
              setEmployeeId(e.target.value)
              setRateText(null)
              setAmountText(null)
            }}
          >
            <option value="">Select employee</option>
            {sortedEmployees.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name} · {e.employeeCode}
              </option>
            ))}
          </select>
        </div>
        <div>
          <Label htmlFor="ot-date" className={FIELD_LABEL}>
            Date
          </Label>
          <Input
            id="ot-date"
            type="date"
            className="mt-1.5"
            value={workDate}
            onChange={(e) => {
              setWorkDate(e.target.value)
              setRateText(null)
              setAmountText(null)
            }}
          />
        </div>
        <div>
          <Label htmlFor="ot-hours" className={FIELD_LABEL}>
            Hours
          </Label>
          <Input
            id="ot-hours"
            className="mt-1.5"
            inputMode="decimal"
            placeholder="e.g. 2"
            value={hours}
            onChange={(e) => {
              setHours(e.target.value)
              setAmountText(null)
            }}
          />
        </div>
        <div>
          <Label htmlFor="ot-rate" className={FIELD_LABEL}>
            Rate / hr
            <span className="font-normal text-hrms-text-muted"> · from salary structure</span>
          </Label>
          <Input
            id="ot-rate"
            className="mt-1.5"
            inputMode="decimal"
            placeholder={rateQuery.isFetching ? 'Loading…' : '0'}
            value={rateText ?? (autoRate != null ? String(autoRate) : '')}
            onChange={(e) => {
              setRateText(e.target.value)
              setAmountText(null)
            }}
          />
        </div>
        <div>
          <Label htmlFor="ot-amount" className={FIELD_LABEL}>
            Amount
          </Label>
          <Input
            id="ot-amount"
            className="mt-1.5"
            inputMode="decimal"
            value={amountText ?? (autoAmount ? String(autoAmount) : '')}
            onChange={(e) => setAmountText(e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="ot-source" className={FIELD_LABEL}>
            Source
          </Label>
          <select
            id="ot-source"
            className={`mt-1.5 ${PAYROLL_DIALOG_SELECT}`}
            value={source}
            onChange={(e) => setSource(e.target.value as VariableSource)}
          >
            <option value="MANUAL">Manual</option>
            <option value="ATTENDANCE">From attendance</option>
          </select>
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="ot-reason" className={FIELD_LABEL}>
            Reason
          </Label>
          <Input
            id="ot-reason"
            className="mt-1.5"
            maxLength={500}
            placeholder="e.g. Release support after hours"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </div>
      </div>

      {noSalary ? (
        <Notice tone="warning">
          No salary structure is in effect for this employee in {formatMonth(workMonth)}. Enter the
          rate manually or set the salary first.
        </Notice>
      ) : autoRate != null ? (
        <Notice tone="info">
          {formatCurrency(autoRate)}/hr = monthly gross ÷ (30 days × 8 hours).{' '}
          {hoursNum > 0 ? (
            <>
              {hoursNum} h × {formatCurrency(rate)} = <strong>{formatCurrency(autoAmount)}</strong>
            </>
          ) : null}
        </Notice>
      ) : null}
    </RecordDialog>
  )
}

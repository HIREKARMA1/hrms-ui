/**
 * Add incentive: employee, type, amount, payout month and a basis line filled from
 * the employee's Leads activity for that month. HR enters the amount.
 */

import { useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getApiErrorMessage } from '@/services/api/errors'

import { useCreatePayrollVariableMutation, useGetLeadBasisQuery } from '../../api/payrollApi'
import { usePayrollActiveEmployees } from '../../hooks/usePayrollActiveEmployees'
import { formatMonth } from '../../utils/formatMonth'
import { INCENTIVE_KINDS, monthParts, monthStartDate } from '../../utils/variablePayView'
import { Notice, RecordDialog } from '../employeePayroll/RecordDialog'
import { PAYROLL_DIALOG_SELECT } from '../shared/payrollUi'

type Props = {
  payrollMonth: string
  onClose: () => void
  showToast: (message: string) => void
}

const FIELD_LABEL = 'text-xs font-semibold text-hrms-navy'

export function AddIncentiveDialog({ payrollMonth, onClose, showToast }: Props) {
  const employees = usePayrollActiveEmployees()
  const [employeeId, setEmployeeId] = useState('')
  const [kind, setKind] = useState(INCENTIVE_KINDS[0])
  const [amount, setAmount] = useState('')
  const [payoutMonth, setPayoutMonth] = useState(payrollMonth)
  const [basisText, setBasisText] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const [create, createState] = useCreatePayrollVariableMutation()

  const { year, month } = monthParts(payoutMonth || payrollMonth)
  const leadQuery = useGetLeadBasisQuery({ employeeId, year, month }, { skip: !employeeId || !payoutMonth })
  const basis = basisText ?? leadQuery.data?.basis ?? ''

  const sortedEmployees = useMemo(
    () => [...employees].sort((a, b) => a.name.localeCompare(b.name)),
    [employees],
  )
  const amountNum = Number(amount) || 0
  const valid = Boolean(employeeId && payoutMonth) && amountNum > 0

  async function save(submit: 'approve' | 'pending') {
    if (!valid) return
    try {
      await create({
        employeeId,
        type: 'INCENTIVE',
        periodMonth: monthStartDate(payoutMonth),
        amount: amountNum,
        source: 'MANUAL',
        subType: kind,
        basis: basis.trim() || null,
        description: note.trim() || null,
        submit,
      }).unwrap()
      showToast(submit === 'approve' ? 'Incentive saved as approved.' : 'Incentive sent for approval.')
      onClose()
    } catch (error) {
      showToast(getApiErrorMessage(error, 'Could not save the incentive.'))
    }
  }

  const busy = createState.isLoading

  return (
    <RecordDialog
      title="Add incentive"
      description="Record an incentive for one employee."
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
          <Label htmlFor="inc-employee" className={FIELD_LABEL}>
            Employee
          </Label>
          <select
            id="inc-employee"
            className={`mt-1.5 ${PAYROLL_DIALOG_SELECT}`}
            value={employeeId}
            onChange={(e) => {
              setEmployeeId(e.target.value)
              setBasisText(null)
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
          <Label htmlFor="inc-type" className={FIELD_LABEL}>
            Type
          </Label>
          <select
            id="inc-type"
            className={`mt-1.5 ${PAYROLL_DIALOG_SELECT}`}
            value={kind}
            onChange={(e) => setKind(e.target.value)}
          >
            {INCENTIVE_KINDS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
        <div>
          <Label htmlFor="inc-amount" className={FIELD_LABEL}>
            Amount
          </Label>
          <div className="relative mt-1.5">
            <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-hrms-text-muted">
              ₹
            </span>
            <Input
              id="inc-amount"
              className="pl-7"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
        </div>
        <div>
          <Label htmlFor="inc-month" className={FIELD_LABEL}>
            Payout month
          </Label>
          <Input
            id="inc-month"
            type="month"
            className="mt-1.5"
            value={payoutMonth}
            onChange={(e) => {
              setPayoutMonth(e.target.value)
              setBasisText(null)
            }}
          />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="inc-basis" className={FIELD_LABEL}>
            Basis
            <span className="font-normal text-hrms-text-muted"> · from Leads Overview, editable</span>
          </Label>
          <Input
            id="inc-basis"
            className="mt-1.5"
            maxLength={200}
            placeholder={leadQuery.isFetching ? 'Loading lead activity…' : 'e.g. 5 leads converted'}
            value={basis}
            onChange={(e) => setBasisText(e.target.value)}
          />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="inc-note" className={FIELD_LABEL}>
            Note
          </Label>
          <Input
            id="inc-note"
            className="mt-1.5"
            maxLength={500}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
      </div>

      <Notice tone="info">
        When approved, this amount is added to the employee&apos;s{' '}
        {payoutMonth ? formatMonth(payoutMonth) : 'payout month'} salary as Other earning.
      </Notice>
    </RecordDialog>
  )
}

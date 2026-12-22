import { Info } from 'lucide-react'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getApiErrorMessage } from '@/services/api/errors'

import {
  useGetPayslipQuery,
  useRecordPayrollPaymentMutation,
  useUpdatePayslipStatusMutation,
} from '../../api/payrollApi'
import type { EmployeeMonthRow, PaymentMode, PayslipDetailDto } from '../../types/payslipRecords'
import { formatCurrency } from '../../utils/formatCurrency'
import { formatDate, todayIsoDate } from '../../utils/formatDate'
import { monthLabel } from '../../utils/payrollRecordState'
import { PAYROLL_DIALOG_SELECT } from '../shared/payrollUi'
import { Notice, RecordDialog } from './RecordDialog'
import { EpfPill, SalaryPill } from './RecordPills'

const MODES: PaymentMode[] = ['NEFT', 'IMPS', 'RTGS', 'CHEQUE', 'CASH']

type Props = {
  row: EmployeeMonthRow
  year: number
  month: number
  onClose: () => void
  showToast: (message: string) => void
}

export function PaymentDialog(props: Props) {
  const slipId = props.row.payslip?.id
  const detail = useGetPayslipQuery(slipId ?? '', { skip: !slipId })
  const description = `${props.row.employeeCode} · ${monthLabel(props.year, props.month, true)}`

  if (!slipId) {
    return (
      <RecordDialog
        title={`Salary payment · ${props.row.name}`}
        description={description}
        onClose={props.onClose}
      >
        <Notice tone="warning">Generate the salary slip before recording a payment.</Notice>
      </RecordDialog>
    )
  }

  return (
    <RecordDialog
      title={`Salary payment · ${props.row.name}`}
      description={description}
      header={
        detail.data ? (
          <div className="mt-2">
            <SalaryPill state={detail.data.salaryState} amountPaid={detail.data.amountPaid} />
          </div>
        ) : null
      }
      onClose={props.onClose}
    >
      {detail.data ? (
        <PaymentForm
          key={`${detail.data.id}-${detail.data.payments.length}`}
          {...props}
          data={detail.data}
        />
      ) : (
        <p className="text-hrms-text-secondary">Loading payment…</p>
      )}
    </RecordDialog>
  )
}

function PaymentForm({
  data,
  onClose,
  showToast,
}: Props & { data: PayslipDetailDto }) {
  const last = data.payments[data.payments.length - 1]
  const balance = data.balance
  const [mode, setMode] = useState<PaymentMode>(last?.mode ?? 'NEFT')
  const [paidOn, setPaidOn] = useState(todayIsoDate())
  const [bankName, setBankName] = useState(last?.bankName ?? data.employee.bankName ?? '')
  const [account, setAccount] = useState(last?.accountMasked ?? data.employee.accountMasked ?? '')
  const [reference, setReference] = useState('')
  const [amount, setAmount] = useState(balance > 0 ? String(balance) : '')
  const [record, recordState] = useRecordPayrollPaymentMutation()
  const [updateStatus, statusState] = useUpdatePayslipStatusMutation()

  async function save(value: number, kind?: 'SALARY' | 'ADJUSTMENT') {
    if (!(value > 0)) {
      showToast('Enter the amount paid.')
      return
    }
    try {
      await record({
        id: data.id,
        amount: value,
        mode,
        paidOn,
        reference: reference.trim() || null,
        bankName: bankName.trim() || null,
        accountMasked: account.trim() || null,
        kind,
      }).unwrap()
      showToast(kind === 'ADJUSTMENT' ? 'Balance paid as an adjustment.' : 'Payment saved.')
      onClose()
    } catch (error) {
      showToast(getApiErrorMessage(error, 'Could not save the payment.'))
    }
  }

  async function markEpf() {
    try {
      await updateStatus({ id: data.id, epfStatus: 'SENT' }).unwrap()
      showToast('EPF marked sent.')
    } catch (error) {
      showToast(getApiErrorMessage(error, 'Could not mark EPF sent.'))
    }
  }

  const busy = recordState.isLoading
  const fullyPaid = balance <= 0.5

  return (
    <div className="space-y-4">
      {data.payments.length > 0 ? (
        <div className="rounded-xl border border-hrms-border">
          <p className="border-b border-hrms-border px-3 py-2 text-xs font-semibold text-hrms-text-secondary uppercase">
            Payments recorded
          </p>
          <ul className="divide-y divide-hrms-border/60 text-sm">
            {data.payments.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
                <span>
                  <span className="font-medium text-hrms-navy">
                    {p.kind === 'ADJUSTMENT' ? 'Adjustment' : 'Salary'}
                  </span>
                  <span className="text-hrms-text-secondary">
                    {' '}
                    · {formatDate(p.paidOn ?? undefined)} · {p.mode}
                    {p.bankName ? ` · ${p.bankName}` : ''}
                    {p.reference ? ` · ${p.reference}` : ''}
                  </span>
                </span>
                <span className="font-semibold tabular-nums">{formatCurrency(p.amount)}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="pay-mode" className="text-xs font-semibold">Payment mode</Label>
          <select
            id="pay-mode"
            className={`${PAYROLL_DIALOG_SELECT} mt-1.5`}
            value={mode}
            onChange={(e) => setMode(e.target.value as PaymentMode)}
          >
            {MODES.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
        <div>
          <Label htmlFor="pay-date" className="text-xs font-semibold">Paid on</Label>
          <Input
            id="pay-date"
            type="date"
            className="mt-1.5"
            value={paidOn}
            onChange={(e) => setPaidOn(e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="pay-bank" className="text-xs font-semibold">Bank</Label>
          <Input
            id="pay-bank"
            className="mt-1.5"
            value={bankName}
            onChange={(e) => setBankName(e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="pay-account" className="text-xs font-semibold">Account</Label>
          <Input
            id="pay-account"
            className="mt-1.5"
            value={account}
            onChange={(e) => setAccount(e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="pay-ref" className="text-xs font-semibold">Reference / UTR</Label>
          <Input
            id="pay-ref"
            className="mt-1.5"
            placeholder="Enter transaction reference"
            value={reference}
            onChange={(e) => setReference(e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="pay-amount" className="text-xs font-semibold">Amount paid</Label>
          <Input
            id="pay-amount"
            className="mt-1.5"
            inputMode="decimal"
            value={amount}
            disabled={fullyPaid}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>
      </div>

      {data.draft ? (
        <Notice tone="warning">
          Revision {data.draft.revisionNo} (net {formatCurrency(data.draft.net)}) is still a
          draft. Publish it from Payslip before settling the difference.
        </Notice>
      ) : null}
      {data.amountPaid > 0 && balance > 0.5 ? (
        <Notice tone="warning">
          <span className="inline-flex items-start gap-2">
            <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <span>
              Revised net pay is <strong>{formatCurrency(data.net)}</strong>. Balance to pay:{' '}
              <strong>{formatCurrency(balance)}</strong>. You can record it as an adjustment
              payment.
            </span>
          </span>
        </Notice>
      ) : null}
      {balance < -0.5 ? (
        <Notice tone="danger">
          {formatCurrency(data.amountPaid)} was paid against a net of {formatCurrency(data.net)}.
          The excess {formatCurrency(-balance)} is recovered from next month&apos;s salary.
        </Notice>
      ) : null}
      {fullyPaid && balance >= -0.5 ? (
        <Notice tone="info">Salary for this month is fully paid.</Notice>
      ) : null}

      <div className="flex items-center justify-between gap-3 rounded-xl border border-hrms-border px-4 py-3">
        <div>
          <p className="font-semibold text-hrms-navy">EPF</p>
          <p className="text-xs text-hrms-text-secondary">
            Mark once the PF challan is paid for this month.
          </p>
        </div>
        {data.epfStatus === 'PENDING' ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={statusState.isLoading}
            onClick={() => void markEpf()}
          >
            Mark EPF sent
          </Button>
        ) : (
          <EpfPill status={data.epfStatus} />
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hrms-border pt-4">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <div className="flex flex-wrap gap-2">
          {data.amountPaid > 0 && balance > 0.5 ? (
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => void save(balance, 'ADJUSTMENT')}
            >
              Pay balance {formatCurrency(balance)}
            </Button>
          ) : null}
          <Button
            type="button"
            disabled={busy || fullyPaid}
            onClick={() => void save(Number(amount))}
          >
            {busy ? 'Saving…' : 'Save payment'}
          </Button>
        </div>
      </div>
    </div>
  )
}

/**
 * Employee: request overtime for a day (From / To) with a live hours and
 * amount estimate at the employee's hourly rate. Goes to HR for approval.
 */

import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getApiErrorMessage } from '@/services/api/errors'

import { useRequestOvertimeMutation } from '../../api/payrollApi'
import { formatCurrency } from '../../utils/formatCurrency'
import { formatHours, hoursBetween, monthBounds, overtimeEstimate } from '../../utils/variablePayView'
import { Notice, RecordDialog } from '../employeePayroll/RecordDialog'

type Props = {
  payrollMonth: string
  rate: number | null
  onClose: () => void
  showToast: (message: string) => void
}

const FIELD_LABEL = 'text-xs font-semibold text-hrms-navy'

function todayInMonth(payrollMonth: string): string {
  const today = new Date()
  const iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  return iso.startsWith(payrollMonth) ? iso : monthBounds(payrollMonth).min
}

export function RequestOvertimeDialog({ payrollMonth, rate, onClose, showToast }: Props) {
  const [date, setDate] = useState(() => todayInMonth(payrollMonth))
  const [fromTime, setFromTime] = useState('18:00')
  const [toTime, setToTime] = useState('20:00')
  const [reason, setReason] = useState('')
  const [request, requestState] = useRequestOvertimeMutation()

  const hours = hoursBetween(fromTime, toTime)
  const estimate = overtimeEstimate(hours, rate)
  const tooLong = hours != null && hours > 16
  const valid = Boolean(date) && hours != null && !tooLong && reason.trim().length > 0

  async function submit() {
    if (!valid) return
    try {
      await request({ date, fromTime, toTime, reason: reason.trim() }).unwrap()
      showToast('Overtime request sent to HR for approval.')
      onClose()
    } catch (error) {
      showToast(getApiErrorMessage(error, 'Could not send the overtime request.'))
    }
  }

  return (
    <RecordDialog
      title="Request overtime"
      description="Tell HR about extra hours you worked."
      size="sm"
      onClose={onClose}
      footer={
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" disabled={!valid || requestState.isLoading} onClick={() => void submit()}>
            {requestState.isLoading ? 'Sending…' : 'Send request'}
          </Button>
        </div>
      }
    >
      <div>
        <Label htmlFor="rq-date" className={FIELD_LABEL}>
          Date
        </Label>
        <Input id="rq-date" type="date" className="mt-1.5" value={date} onChange={(e) => setDate(e.target.value)} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="rq-from" className={FIELD_LABEL}>
            From
          </Label>
          <Input
            id="rq-from"
            type="time"
            className="mt-1.5"
            value={fromTime}
            onChange={(e) => setFromTime(e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="rq-to" className={FIELD_LABEL}>
            To
          </Label>
          <Input id="rq-to" type="time" className="mt-1.5" value={toTime} onChange={(e) => setToTime(e.target.value)} />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 rounded-xl bg-hrms-muted-bg px-3 py-2.5 text-sm" aria-live="polite">
        <div>
          <p className="text-xs text-hrms-text-secondary">Hours</p>
          <p className="font-semibold tabular-nums text-hrms-navy">{formatHours(hours)}</p>
        </div>
        <div>
          <p className="text-xs text-hrms-text-secondary">Estimated at</p>
          <p className="font-semibold tabular-nums text-hrms-navy">
            {rate != null ? `${formatCurrency(rate)}/hr` : '—'}
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs text-hrms-text-secondary">Amount</p>
          <p className="font-bold tabular-nums text-hrms-navy">
            {estimate != null ? formatCurrency(estimate) : '—'}
          </p>
        </div>
      </div>
      {tooLong ? (
        <Notice tone="warning">One request can cover at most 16 hours.</Notice>
      ) : null}
      {rate == null ? (
        <Notice tone="warning">
          Your salary is not set up for this month yet, so HR can&apos;t estimate the amount. Please contact HR.
        </Notice>
      ) : null}

      <div>
        <Label htmlFor="rq-reason" className={FIELD_LABEL}>
          Reason
        </Label>
        <textarea
          id="rq-reason"
          className="mt-1.5 min-h-20 w-full rounded-xl border border-hrms-border px-3 py-2 text-sm text-hrms-navy focus-visible:ring-2 focus-visible:ring-hrms-focus focus-visible:outline-none"
          maxLength={500}
          placeholder="e.g. Production release support"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </div>

      <Notice tone="info">The final amount is confirmed when the request is approved.</Notice>
    </RecordDialog>
  )
}

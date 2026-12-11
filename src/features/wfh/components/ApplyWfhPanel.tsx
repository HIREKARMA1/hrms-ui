/**
 * Work-from-home request form shown inside the Apply leave dialog ("Work from home" mode).
 * Past dates need the check-in / check-out times worked; they become web punches on approval.
 */
import { format } from 'date-fns'
import { Clock, House, Info } from 'lucide-react'
import { useState } from 'react'

import { DatePicker } from '@/components/ui/date-picker'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  LeaveDialogBody,
  LeaveDialogFooter,
  LeaveDialogFooterActions,
} from '@/features/leave/components/shared/LeaveDialog'
import { getApiErrorMessage } from '@/services/api/errors'

import { useCreateWfhRequestMutation } from '../api/wfhApi'
import { formatClockText, formatWfhRange, wfhDayCount } from '../utils/wfhDisplay'

type Props = {
  onSubmitted: () => void
}

const MAX_DAYS = 31

export function ApplyWfhPanel({ onSubmitted }: Props) {
  const today = format(new Date(), 'yyyy-MM-dd')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [reason, setReason] = useState('')
  const [checkIn, setCheckIn] = useState('10:15')
  const [checkOut, setCheckOut] = useState('19:15')
  const [error, setError] = useState<string | null>(null)
  const [createRequest, { isLoading }] = useCreateWfhRequestMutation()

  const days = wfhDayCount(fromDate, toDate)
  const includesPast = Boolean(fromDate) && fromDate < today
  const problems: string[] = []
  if (!fromDate || !toDate) problems.push('Select the WFH dates.')
  else if (toDate < fromDate) problems.push('To date must be on or after From date.')
  else if (days > MAX_DAYS) problems.push(`A request can cover at most ${MAX_DAYS} days.`)
  if (includesPast && (!checkIn || !checkOut)) problems.push('Enter check-in and check-out times for past dates.')
  if (includesPast && checkIn && checkOut && checkOut <= checkIn) problems.push('Check-out must be after check-in.')
  if (reason.trim().length < 3) problems.push('Add a reason (at least 3 characters).')

  const submit = async () => {
    setError(null)
    try {
      await createRequest({
        startDate: fromDate,
        endDate: toDate,
        reason: reason.trim(),
        ...(includesPast ? { checkIn, checkOut } : {}),
      }).unwrap()
      onSubmitted()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not submit the WFH request.'))
    }
  }

  return (
    <>
      <LeaveDialogBody className="flex min-h-0 flex-1 flex-col bg-hrms-muted-bg/25 p-0">
        <div className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-[1.15fr_1fr] lg:overflow-hidden">
          <div className="space-y-5 border-b border-hrms-border bg-white p-5 lg:overflow-y-auto lg:border-r lg:border-b-0">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="wfh-from-date">From *</Label>
                <DatePicker
                  id="wfh-from-date"
                  value={fromDate}
                  onChange={(next) => {
                    setFromDate(next)
                    if (!toDate || toDate < next) setToDate(next)
                  }}
                  popoverModal
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="wfh-to-date">To *</Label>
                <DatePicker
                  id="wfh-to-date"
                  value={toDate}
                  onChange={setToDate}
                  minDate={fromDate || undefined}
                  popoverModal
                />
              </div>
            </div>

            {includesPast ? (
              <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/60 p-4">
                <p className="flex items-center gap-2 text-sm font-semibold text-amber-900">
                  <Clock className="h-4 w-4" /> Past dates — enter the times you worked
                </p>
                <p className="text-xs text-amber-900/80">
                  These times are used as your check-in and check-out for every past working day in
                  the range once the request is approved.
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="wfh-check-in">Check-in *</Label>
                    <Input
                      id="wfh-check-in"
                      type="time"
                      value={checkIn}
                      onChange={(event) => setCheckIn(event.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="wfh-check-out">Check-out *</Label>
                    <Input
                      id="wfh-check-out"
                      type="time"
                      value={checkOut}
                      onChange={(event) => setCheckOut(event.target.value)}
                    />
                  </div>
                </div>
              </div>
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="wfh-reason">Reason *</Label>
              <Textarea
                id="wfh-reason"
                rows={4}
                placeholder="Why do you need to work from home?"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
              />
            </div>
          </div>

          <div className="space-y-4 bg-hrms-muted-bg/30 p-5 lg:overflow-y-auto">
            <div className="rounded-2xl border border-hrms-border bg-white p-4">
              <p className="flex items-center gap-2 text-sm font-semibold text-hrms-navy">
                <House className="h-4 w-4 text-teal" /> Work from home request
              </p>
              <dl className="mt-3 space-y-2 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-hrms-text-muted">Dates</dt>
                  <dd className="text-right text-hrms-navy">
                    {fromDate && toDate && toDate >= fromDate
                      ? formatWfhRange({ startDate: fromDate, endDate: toDate })
                      : '—'}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-hrms-text-muted">Days</dt>
                  <dd className="font-semibold text-hrms-navy">{days || '—'}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-hrms-text-muted">Attendance</dt>
                  <dd className="text-right text-hrms-navy">
                    {includesPast
                      ? `${formatClockText(checkIn)} – ${formatClockText(checkOut)} (past days)`
                      : 'Web check-in / check-out'}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="flex gap-2 rounded-xl border border-hrms-border bg-white p-3 text-xs text-hrms-text-muted">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-teal" />
              <p>
                Your manager or HR approves the request. After approval you can check in and out
                once a day from the website. Biometric punches are ignored on WFH days, and the
                day is marked present, late, half day or absent from your web punches.
              </p>
            </div>

            {error ? <p className="text-sm text-hrms-danger">{error}</p> : null}
          </div>
        </div>
      </LeaveDialogBody>
      <LeaveDialogFooter className="bg-white">
        <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className={problems.length ? 'text-xs text-hrms-text-muted' : 'text-xs text-hrms-success'}>
            {problems[0] ?? 'Ready to send for approval.'}
          </p>
          <LeaveDialogFooterActions
            primaryLabel="Send WFH request"
            loading={isLoading}
            primaryDisabled={problems.length > 0}
            primaryDisabledTitle={problems[0]}
            onPrimary={() => void submit()}
          />
        </div>
      </LeaveDialogFooter>
    </>
  )
}

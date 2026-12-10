/**
 * Left column form fields for ApplyLeaveDialog.
 */

import { useMemo } from 'react'
import { DatePicker } from '@/components/ui/date-picker'
import { cn } from '@/lib/utils'

import { LEAVE_TYPE_LABELS } from '../../constants/leaveTypeCodes'
import type { ApplyLeaveTypeOption } from '../../utils/applyLeaveTypeOptionsFromBalance'
import { ApplyLeaveTypeSelect } from './ApplyLeaveTypeSelect'
import type { LeaveSettings, LeaveTypePolicy } from '../../types/leaveSettings'
import type { HalfDayPortion } from '../../types/leaveRequest'
import type { LeaveValidationResult } from '../../utils/validateLeaveRequest'
import { applyLeavePolicyDisplayHint } from '../../utils/applyLeavePolicyDisplayHint'
import { showZeroPaidBalanceHint } from '../../utils/applyLeaveZeroBalanceHint'
import { leaveTodayIso } from '../../utils/leaveToday'
import { ApplyLeaveBalanceStrip } from './ApplyLeaveBalanceStrip'
import { LeaveDialogAttachmentField } from '../shared/LeaveDialogAttachmentField'
import { LeaveDialogField } from '../shared/LeaveDialogField'
import { LEAVE_DIALOG_TEXTAREA } from '../shared/leaveUi'
import {
  ApplyLeaveDayDurationControl,
  applyLeaveDurationHint,
} from './ApplyLeaveDayDurationControl'
import { ApplyLeaveSectionTitle } from './ApplyLeaveSectionTitle'
import { ApplyLeaveComposeDetailsTable } from './ApplyLeaveComposeDetailsTable'

type ApplyLeaveFormColumnProps = {
  settings: LeaveSettings
  /** Available days for a type code, or null when unknown. */
  balanceFor: (code: string) => number | null
  policy: LeaveTypePolicy | undefined
  preview: LeaveValidationResult | null
  leaveTypeCode: string
  setLeaveTypeCode: (v: string) => void
  fromDate: string
  setFromDate: (v: string) => void
  toDate: string
  setToDate: (v: string) => void
  portion: HalfDayPortion
  setPortion: (v: HalfDayPortion) => void
  halfDayAvailable: boolean
  halfDayAllowedByPolicy: boolean
  reason: string
  setReason: (v: string) => void
  attachmentName: string
  setAttachmentName: (v: string) => void
  convertLwp: boolean
  setConvertLwp: (v: boolean) => void
  touched: Record<string, boolean>
  setTouched: (fn: (t: Record<string, boolean>) => Record<string, boolean>) => void
  compactAttachment?: boolean
  /** From GET leave balance; `null`/`undefined` = demo settings list */
  balanceTypeOptions?: ApplyLeaveTypeOption[] | null
  balanceTypesLoading?: boolean
  datesSectionId?: string
  notesSectionId?: string
  validationAttempted?: boolean
  layout?: 'classic' | 'email'
}

const SECTION_CLASS = 'space-y-2.5 rounded-xl border border-hrms-border/70 bg-hrms-muted-bg/25 p-4'

export function ApplyLeaveFormColumn(props: ApplyLeaveFormColumnProps) {
  const balanceOptions = props.balanceTypeOptions
  const demoOptions = useMemo(() => {
    if (balanceOptions) return undefined
    return props.settings.leaveTypes
      .filter((item) => item.enabled)
      .map((item) => ({
        code: item.code,
        label: LEAVE_TYPE_LABELS[item.code as keyof typeof LEAVE_TYPE_LABELS] ?? item.label,
        available: props.balanceFor(item.code),
      }))
  }, [balanceOptions, props.balanceFor, props.settings.leaveTypes])

  const typeSelectDisabled = Boolean(
    props.balanceTypesLoading && balanceOptions && balanceOptions.length === 0,
  )
  const policyHint = applyLeavePolicyDisplayHint(props.policy)
  const selectedBalanceRow = balanceOptions?.find((row) => row.code === props.leaveTypeCode)
  const selectedAvail = props.balanceFor(props.leaveTypeCode)
  const needCert =
    props.policy?.medicalCertificateAfterDays !== null &&
    (props.preview?.daysCounted ?? 0) >= (props.policy?.medicalCertificateAfterDays ?? 999)
  const zeroPaidBalance = showZeroPaidBalanceHint(props.policy, props.leaveTypeCode, selectedAvail)

  const durationHint = applyLeaveDurationHint(
    props.portion,
    props.preview?.daysCounted,
    Boolean(props.fromDate && props.toDate),
  )

  const reasonMissing = !props.reason.trim()
  const showReasonError = reasonMissing && (props.touched.reason || props.validationAttempted)
  const layout = props.layout ?? 'classic'

  const compactControl = layout === 'email'
  const datePickerClass = compactControl ? 'h-9 text-sm' : undefined
  const typeTriggerClass = compactControl ? 'h-9 min-w-0 text-sm' : 'min-w-0'

  const typeField = (
    <LeaveDialogField label="Leave type" htmlFor="leave-type" required>
      <ApplyLeaveTypeSelect
        id="leave-type"
        value={props.leaveTypeCode}
        options={balanceOptions ?? []}
        demoOptions={demoOptions}
        loading={Boolean(props.balanceTypesLoading && balanceOptions && balanceOptions.length === 0)}
        disabled={typeSelectDisabled}
        onChange={props.setLeaveTypeCode}
        triggerClassName={typeTriggerClass}
      />
    </LeaveDialogField>
  )

  const fromDatePicker = (
    <DatePicker
      id="from-date"
      value={props.fromDate}
      minDate={leaveTodayIso()}
      placeholder="Start date"
      popoverModal
      className={datePickerClass}
      onChange={(next) => {
        props.setFromDate(next)
        if (props.portion !== 'full') props.setToDate(next)
        props.setTouched((t) => ({ ...t, from: true }))
      }}
    />
  )

  const toDatePicker = (
    <DatePicker
      id="to-date"
      value={props.toDate}
      minDate={props.fromDate || leaveTodayIso()}
      placeholder="End date"
      popoverModal
      className={datePickerClass}
      onChange={(next) => {
        props.setToDate(next)
        props.setTouched((t) => ({ ...t, to: true }))
      }}
    />
  )

  const fromDateField = (
    <LeaveDialogField label="From" htmlFor="from-date" required>
      {fromDatePicker}
    </LeaveDialogField>
  )

  const toDateField = (
    <LeaveDialogField label="To" htmlFor="to-date" required>
      {toDatePicker}
    </LeaveDialogField>
  )

  const datesFields = (
    <>
      {fromDateField}
      {toDateField}
    </>
  )

  const dayDurationControl =
    props.fromDate || props.halfDayAllowedByPolicy ? (
      <ApplyLeaveDayDurationControl
        portion={props.portion}
        setPortion={props.setPortion}
        fromDate={props.fromDate}
        toDate={props.toDate}
        setToDate={props.setToDate}
        halfDayAvailable={props.halfDayAvailable}
        halfDayAllowedByPolicy={props.halfDayAllowedByPolicy}
        compact={compactControl}
      />
    ) : null

  const reasonField = (
    <LeaveDialogField
      label={layout === 'email' ? 'Message' : 'Reason'}
      htmlFor="leave-reason"
      required
      touched={showReasonError}
      error={showReasonError ? 'Reason is required.' : undefined}
    >
      <textarea
        id="leave-reason"
        rows={layout === 'email' ? 6 : 3}
        placeholder={
          layout === 'email'
            ? 'Reason for leave (included in the email to approvers)…'
            : 'e.g. medical appointment, family event, travel'
        }
        className={cn(
          LEAVE_DIALOG_TEXTAREA,
          layout === 'email' &&
            'min-h-[9rem] resize-y border-hrms-border/70 bg-white shadow-sm focus:border-hrms-primary/50',
        )}
        value={props.reason}
        onChange={(e) => props.setReason(e.target.value)}
        onBlur={() => props.setTouched((t) => ({ ...t, reason: true }))}
      />
    </LeaveDialogField>
  )

  const attachmentField = (
    <LeaveDialogField label="Attachment" htmlFor="leave-file">
      <LeaveDialogAttachmentField
        attachmentName={props.attachmentName}
        onAttachmentNameChange={props.setAttachmentName}
        compact={props.compactAttachment}
        needCert={needCert}
      />
    </LeaveDialogField>
  )

  if (layout === 'email') {
    const daysCounted = props.preview?.daysCounted
    const daysLabel =
      daysCounted != null && daysCounted > 0 ? String(daysCounted) : '—'

    return (
      <div className="flex flex-col pb-5">
        <section
          id={props.notesSectionId}
          className="border-b border-hrms-border/50 px-3 py-3 sm:px-5 sm:py-4"
        >
          {reasonField}
        </section>

        <section id={props.datesSectionId} className="space-y-3 px-3 py-3 sm:px-5 sm:py-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-hrms-text-muted">
              Leave details
            </p>
            <p className="mt-0.5 text-xs text-hrms-text-muted">
              Shown in the email below your message.
            </p>
          </div>
          <ApplyLeaveComposeDetailsTable
            leaveTypeCell={
              <ApplyLeaveTypeSelect
                id="leave-type"
                value={props.leaveTypeCode}
                options={balanceOptions ?? []}
                demoOptions={demoOptions}
                loading={Boolean(
                  props.balanceTypesLoading && balanceOptions && balanceOptions.length === 0,
                )}
                disabled={typeSelectDisabled}
                onChange={props.setLeaveTypeCode}
                triggerClassName={cn(typeTriggerClass, 'w-full max-w-full')}
              />
            }
            datesCell={
              <div className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2">
                <div className="min-w-0">
                  <label
                    htmlFor="from-date"
                    className="mb-1 block text-[11px] font-medium text-hrms-text-muted"
                  >
                    Start
                  </label>
                  {fromDatePicker}
                </div>
                <div className="min-w-0">
                  <label
                    htmlFor="to-date"
                    className="mb-1 block text-[11px] font-medium text-hrms-text-muted"
                  >
                    End
                  </label>
                  {toDatePicker}
                </div>
              </div>
            }
            durationCell={dayDurationControl ?? <span className="text-hrms-text-muted">—</span>}
            daysLabel={daysLabel}
          />
          <ApplyLeaveBalanceStrip
            available={selectedAvail}
            used={selectedBalanceRow?.used}
            pending={selectedBalanceRow?.pending}
          />
          {policyHint ? <p className="text-xs text-hrms-text-muted">{policyHint}</p> : null}
          {zeroPaidBalance ? (
            <p className="text-xs leading-relaxed text-amber-950" role="status">
              0 paid days available — extra time may be recorded as LOP, or choose LOP leave type.
            </p>
          ) : null}
          {durationHint ? (
            <p className="text-xs font-medium tabular-nums text-hrms-navy">{durationHint}</p>
          ) : (
            <p className="text-xs text-hrms-text-muted">Set dates to calculate working days.</p>
          )}
        </section>

        <section className="space-y-3 border-t border-hrms-border/50 px-3 py-3 sm:px-5">
          {attachmentField}
          {props.preview?.warnings.some((item) => item.includes('Convert the extra')) ? (
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={props.convertLwp}
                onChange={(e) => props.setConvertLwp(e.target.checked)}
              />
              Convert extra days to Leave Without Pay
            </label>
          ) : null}
        </section>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4 px-5 py-4 pb-8 sm:px-6">
      <section className={SECTION_CLASS}>
        <ApplyLeaveSectionTitle>Leave details</ApplyLeaveSectionTitle>
        {typeField}
        <ApplyLeaveBalanceStrip
          available={selectedAvail}
          used={selectedBalanceRow?.used}
          pending={selectedBalanceRow?.pending}
        />
        {policyHint ? <p className="text-xs text-hrms-text-muted">{policyHint}</p> : null}
        {zeroPaidBalance ? (
          <p
            className="rounded-lg border border-amber-200/80 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-950"
            role="status"
          >
            You have <span className="font-semibold">0 days</span> available for this paid leave type. Extra time is
            recorded as <span className="font-semibold">loss of pay</span>, or switch to{' '}
            <span className="font-semibold">Leave without pay / LOP</span> if that fits your case.
          </p>
        ) : null}
      </section>

      <section id={props.datesSectionId} className={SECTION_CLASS}>
        <ApplyLeaveSectionTitle>Dates</ApplyLeaveSectionTitle>
        <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">{datesFields}</div>
        {dayDurationControl}
        {durationHint ? (
          <p className="rounded-lg bg-white px-3 py-2 text-center text-sm font-medium tabular-nums text-hrms-navy">
            {durationHint}
          </p>
        ) : (
          <p className="text-xs text-hrms-text-muted">
            Pick from and to dates. Use full day or half day when your leave type allows it.
          </p>
        )}
      </section>

      <section id={props.notesSectionId} className={SECTION_CLASS}>
        <ApplyLeaveSectionTitle>Notes</ApplyLeaveSectionTitle>
        {reasonField}
        {attachmentField}
      </section>

      {props.preview?.warnings.some((item) => item.includes('Convert the extra')) ? (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={props.convertLwp} onChange={(e) => props.setConvertLwp(e.target.checked)} />
          Convert extra days to Leave Without Pay
        </label>
      ) : null}
    </div>
  )
}

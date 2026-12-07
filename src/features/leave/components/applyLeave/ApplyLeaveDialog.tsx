/**
 * Two-column Apply for leave dialog with validation preview and summary panel.
 * HR “apply on behalf” reuses the same form, preview, and footer patterns.
 */

import { CalendarPlus, UserRound } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'

import { cn } from '@/lib/utils'

import type { LeaveEmployee } from '../../types/employee'
import type { LeaveSettings } from '../../types/leaveSettings'
import type { LedgerEntry } from '../../types/ledger'
import type { HalfDayPortion, LeaveRequest } from '../../types/leaveRequest'
import {
  applyLeaveDialogFooterStatus,
  applyLeaveSubmitDisabledTitle,
} from '../../utils/applyLeaveDialogFooterStatus'
import { applyLeaveDisplayPreview } from '../../utils/applyLeaveValidationDisplay'
import type { ApplyLeaveTypeOption } from '../../utils/applyLeaveTypeOptionsFromBalance'
import {
  LeaveDialogBody,
  LeaveDialogCloseButton,
  LeaveDialogContent,
  LeaveDialogFooter,
  LeaveDialogFooterActions,
  LeaveDialogHeader,
  LeaveDialogRoot,
} from '../shared/LeaveDialog'
import type { BackendLeaveComposePreview } from '../../api/leaveApi.types'
import { applyLeaveComposeSubject } from '../../utils/applyLeaveComposeSubject'
import { LEAVE_TYPE_LABELS } from '../../constants/leaveTypeCodes'
import { ApplyLeaveComposeCard } from './ApplyLeaveComposeCard'
import {
  ApplyLeaveComposeHeader,
  leaveComposeNotifyToEmpty,
} from './ApplyLeaveComposeHeader'
import { ApplyLeaveFormColumn } from './ApplyLeaveFormColumn'
import { ApplyLeaveSummaryPanel } from './ApplyLeaveSummaryPanel'
import { OnBehalfEmployeeSection } from './onBehalf/OnBehalfEmployeeSection'
import { useApplyLeaveDialogState } from './useApplyLeaveDialogState'

type ApplyLeaveDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  employee: LeaveEmployee
  settings: LeaveSettings
  ledger: LedgerEntry[]
  existing: LeaveRequest[]
  employees: LeaveEmployee[]
  saving?: boolean
  submitterName?: string
  serverBalances?: Record<string, number> | null
  balanceTypeOptions?: ApplyLeaveTypeOption[] | null
  balanceTypesLoading?: boolean
  /** When true, show server To/Cc preview (live API mode). */
  composePreviewEnabled?: boolean
  composePreview?: BackendLeaveComposePreview | null
  composePreviewLoading?: boolean
  composePreviewError?: string | null
  onSubmit: (input: ApplyLeaveSubmitInput) => ApplyLeaveSubmitOutcome
  hrEmployeePicker?: {
    options: LeaveEmployee[]
    value: string
    onChange: (employeeId: string) => void
  }
}

export type ApplyLeaveSubmitInput = {
  leaveTypeCode: string
  fromDate: string
  toDate: string
  reason: string
  attachmentName?: string
  convertExtraToLwp?: boolean
  portion?: HalfDayPortion
}

export type ApplyLeaveSubmitOutcome = void | boolean | Promise<void | boolean>

export function ApplyLeaveDialog(props: ApplyLeaveDialogProps) {
  const {
    open,
    onOpenChange,
    employee,
    settings,
    ledger,
    existing,
    employees,
    saving,
    onSubmit,
    hrEmployeePicker,
    submitterName,
    serverBalances,
    balanceTypeOptions,
    balanceTypesLoading,
    composePreviewEnabled,
    composePreview,
    composePreviewLoading,
    composePreviewError,
  } = props
  const onBehalf = Boolean(hrEmployeePicker)
  const state = useApplyLeaveDialogState(
    employee,
    settings,
    ledger,
    existing,
    employees,
    serverBalances,
    balanceTypeOptions,
  )
  const { reset: resetForm } = state

  const [validationAttempted, setValidationAttempted] = useState(false)

  useEffect(() => {
    if (!open) setValidationAttempted(false)
  }, [open])

  useEffect(() => {
    resetForm()
    setValidationAttempted(false)
  }, [employee.id, resetForm])

  const handleOpenChange = (next: boolean) => {
    if (!next) {
      setValidationAttempted(false)
      resetForm()
    }
    onOpenChange(next)
  }

  const handlePrimary = async () => {
    const outcome = await onSubmit(state.submitPayload)
    if (outcome === false) return
    resetForm()
    onOpenChange(false)
  }

  const displayPreview = useMemo(
    () => applyLeaveDisplayPreview(state.preview, validationAttempted),
    [state.preview, validationAttempted],
  )
  const displayErrorCount = displayPreview?.errors.length ?? 0
  const primaryDisabled = !state.preview || displayErrorCount > 0 || !state.reason.trim()
  const hasReason = Boolean(state.reason.trim())

  const markValidationAttempted = useCallback(() => setValidationAttempted(true), [])

  const focusDatesSection = useCallback(() => {
    document.getElementById('apply-leave-dates-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    requestAnimationFrame(() => document.getElementById('from-date')?.focus())
  }, [])

  const focusReasonSection = useCallback(() => {
    document.getElementById('apply-leave-notes-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    requestAnimationFrame(() => document.getElementById('leave-reason')?.focus())
  }, [])

  const footerStatus = useMemo(
    () =>
      applyLeaveDialogFooterStatus({
        hasDates: state.hasDates,
        hasReason,
        preview: state.preview,
        validationAttempted,
      }),
    [hasReason, state.hasDates, state.preview, validationAttempted],
  )

  const submitDisabledTitle = useMemo(
    () =>
      primaryDisabled
        ? applyLeaveSubmitDisabledTitle({
            hasDates: state.hasDates,
            hasReason,
            preview: state.preview,
            validationAttempted,
          })
        : undefined,
    [hasReason, primaryDisabled, state.hasDates, state.preview, validationAttempted],
  )

  const handleDisabledSubmit = useCallback(() => {
    markValidationAttempted()
    if (!state.hasDates) {
      focusDatesSection()
      return
    }
    if (!hasReason) focusReasonSection()
  }, [focusDatesSection, focusReasonSection, hasReason, markValidationAttempted, state.hasDates])

  const subtitleId = onBehalf ? 'apply-on-behalf-subtitle' : 'apply-leave-subtitle'

  const leaveTypeLabel = useMemo(() => {
    if (!state.leaveTypeCode) return undefined
    return (
      LEAVE_TYPE_LABELS[state.leaveTypeCode as keyof typeof LEAVE_TYPE_LABELS] ?? state.leaveTypeCode
    )
  }, [state.leaveTypeCode])

  const composeSubject = useMemo(
    () =>
      applyLeaveComposeSubject({
        applicantName: employee.name,
        leaveTypeLabel,
        fromDate: state.fromDate,
        toDate: state.toDate,
      }),
    [employee.name, leaveTypeLabel, state.fromDate, state.toDate],
  )

  const emailLayout = Boolean(composePreviewEnabled)
  const formColumnProps = {
    settings,
    balanceFor: state.balanceFor,
    policy: state.policy,
    preview: state.preview,
    leaveTypeCode: state.leaveTypeCode,
    setLeaveTypeCode: state.setLeaveTypeCode,
    fromDate: state.fromDate,
    setFromDate: state.setFromDate,
    toDate: state.toDate,
    setToDate: state.setToDate,
    portion: state.portion,
    setPortion: state.setPortion,
    halfDayAvailable: state.halfDayAvailable,
    reason: state.reason,
    setReason: state.setReason,
    attachmentName: state.attachmentName,
    setAttachmentName: state.setAttachmentName,
    convertLwp: state.convertLwp,
    setConvertLwp: state.setConvertLwp,
    touched: state.touched,
    setTouched: state.setTouched,
    balanceTypeOptions,
    balanceTypesLoading,
    compactAttachment: true as const,
    datesSectionId: 'apply-leave-dates-section',
    notesSectionId: 'apply-leave-notes-section',
    validationAttempted,
    layout: emailLayout ? ('email' as const) : ('classic' as const),
  }

  const summaryPanel = (
    <ApplyLeaveSummaryPanel
      preview={displayPreview}
      chain={state.chain}
      balanceBefore={state.balanceBefore}
      balanceAfter={state.balanceAfter}
      applicantName={employee.name}
      hasDates={state.hasDates}
      hasType={Boolean(state.leaveTypeCode)}
      hasReason={hasReason}
      onBehalf={onBehalf}
      submitterName={submitterName}
      layout={emailLayout ? 'rail' : 'classic'}
      composeSubject={emailLayout ? composeSubject : undefined}
      reasonPreview={emailLayout && state.reason.trim() ? state.reason.trim() : undefined}
      notifyToEmpty={
        emailLayout
          ? leaveComposeNotifyToEmpty(composePreview, composePreviewLoading)
          : false
      }
      notifyLoadError={emailLayout ? composePreviewError : null}
    />
  )

  return (
    <LeaveDialogRoot open={open} onOpenChange={handleOpenChange}>
      <LeaveDialogContent size="xl" describedBy={subtitleId} className="max-h-[min(90vh,calc(100dvh-2rem))]">
        <LeaveDialogHeader
          title={
            emailLayout
              ? onBehalf
                ? 'Leave request on behalf'
                : 'New leave request'
              : onBehalf
                ? 'Apply on behalf'
                : 'Apply for leave'
          }
          subtitle={
            emailLayout
              ? 'Approvers receive an email when you send. Complete the message and check the summary.'
              : onBehalf
                ? 'Select an employee, then complete leave type, dates, and reason.'
                : 'Select a leave type, set your dates, then add a short reason.'
          }
          subtitleId={subtitleId}
          icon={onBehalf ? UserRound : CalendarPlus}
        />
        <LeaveDialogBody className="flex min-h-0 flex-1 flex-col overflow-hidden bg-hrms-muted-bg/25 p-0">
          <div
            className={cn(
              'grid min-h-0 min-h-[22rem] flex-1 grid-cols-1',
              emailLayout ? 'lg:grid-cols-[minmax(0,1.35fr)_minmax(280px,0.9fr)]' : 'lg:grid-cols-[1.15fr_1fr]',
            )}
          >
            {emailLayout ? (
              <ApplyLeaveComposeCard
                chrome={
                  <>
                    <ApplyLeaveComposeHeader
                      enabled
                      preview={composePreview}
                      subject={composeSubject}
                      loading={composePreviewLoading}
                      errorMessage={composePreviewError}
                    />
                    {onBehalf && hrEmployeePicker ? (
                      <OnBehalfEmployeeSection
                        variant="inline"
                        options={hrEmployeePicker.options}
                        value={hrEmployeePicker.value}
                        onChange={hrEmployeePicker.onChange}
                        employee={employee}
                        submitterName={submitterName}
                      />
                    ) : null}
                  </>
                }
              >
                <ApplyLeaveFormColumn {...formColumnProps} />
              </ApplyLeaveComposeCard>
            ) : (
              <div className="min-h-0 overflow-y-auto overscroll-contain border-b border-hrms-border bg-white lg:border-b-0 lg:border-r">
                {onBehalf && hrEmployeePicker ? (
                  <OnBehalfEmployeeSection
                    options={hrEmployeePicker.options}
                    value={hrEmployeePicker.value}
                    onChange={hrEmployeePicker.onChange}
                    employee={employee}
                    submitterName={submitterName}
                  />
                ) : null}
                <ApplyLeaveFormColumn {...formColumnProps} layout="classic" />
              </div>
            )}
            <div
              className={cn(
                'min-h-0 overflow-y-auto overscroll-contain border-t border-hrms-border/70 bg-hrms-muted-bg/20 lg:border-t-0 lg:border-l',
                emailLayout ? 'p-4 sm:p-5' : 'bg-hrms-muted-bg/30 p-5',
              )}
            >
              {summaryPanel}
            </div>
          </div>
        </LeaveDialogBody>
        <LeaveDialogFooter className="bg-white">
          <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
              <p
                className={cn(
                  footerStatus.tone === 'error' && 'text-hrms-danger',
                  footerStatus.tone === 'warning' && 'text-amber-900',
                  footerStatus.tone === 'success' && 'text-hrms-success',
                  footerStatus.tone === 'muted' && 'text-hrms-text-muted',
                )}
              >
                {footerStatus.message}
              </p>
              {footerStatus.jumpTo === 'dates' ? (
                <button
                  type="button"
                  className="font-semibold text-hrms-primary underline-offset-2 hover:underline"
                  onClick={focusDatesSection}
                >
                  Go to dates
                </button>
              ) : null}
              {footerStatus.jumpTo === 'reason' ? (
                <button
                  type="button"
                  className="font-semibold text-hrms-primary underline-offset-2 hover:underline"
                  onClick={focusReasonSection}
                >
                  Go to reason
                </button>
              ) : null}
            </div>
            <LeaveDialogFooterActions
              primaryLabel={onBehalf ? 'Send on behalf' : 'Send request'}
              loading={saving}
              primaryDisabled={primaryDisabled}
              primaryDisabledTitle={submitDisabledTitle}
              onDisabledPrimaryPress={handleDisabledSubmit}
              onPrimary={() => void handlePrimary()}
            />
          </div>
        </LeaveDialogFooter>
        <LeaveDialogCloseButton />
      </LeaveDialogContent>
    </LeaveDialogRoot>
  )
}
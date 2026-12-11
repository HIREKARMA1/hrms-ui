/**
 * Two-column Apply for leave dialog with validation preview and summary panel.
 * HR “apply on behalf” reuses the same form, preview, and footer patterns.
 */

import { CalendarPlus, House, UserRound } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'

import { ApplyWfhPanel } from '@/features/wfh/components/ApplyWfhPanel'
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
import {
  LEAVE_APPLY_MAIL_SUBJECT_MAX_LENGTH,
  normalizeLeaveMailSubject,
} from '../../utils/leaveApplyMailSubject'
import { LEAVE_TYPE_LABELS } from '../../constants/leaveTypeCodes'
import { ApplyLeaveComposeCard } from './ApplyLeaveComposeCard'
import { ApplyLeaveComposeHeader, leaveComposeNotifyToEmpty } from './ApplyLeaveComposeHeader'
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
  /** Called after a work-from-home request was sent (the dialog closes itself). */
  onWfhSubmitted?: () => void
}

export type ApplyLeaveSubmitInput = {
  leaveTypeCode: string
  fromDate: string
  toDate: string
  reason: string
  attachmentName?: string
  convertExtraToLwp?: boolean
  portion?: HalfDayPortion
  /** Email subject (required in compose layout). */
  mailSubject?: string
  requireMailSubject?: boolean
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
    onWfhSubmitted,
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
  const [mailSubject, setMailSubject] = useState('')
  const [requestKind, setRequestKind] = useState<'leave' | 'wfh'>('leave')
  const wfhAvailable = !onBehalf

  useEffect(() => {
    if (!open) {
      setValidationAttempted(false)
      setMailSubject('')
      setRequestKind('leave')
    }
  }, [open])

  useEffect(() => {
    resetForm()
    setValidationAttempted(false)
    setMailSubject('')
  }, [employee.id, resetForm])

  const handleOpenChange = (next: boolean) => {
    if (!next) {
      setValidationAttempted(false)
      setMailSubject('')
      resetForm()
    }
    onOpenChange(next)
  }

  const emailLayout = Boolean(composePreviewEnabled)

  const leaveTypeLabel = useMemo(() => {
    if (!state.leaveTypeCode) return undefined
    return (
      LEAVE_TYPE_LABELS[state.leaveTypeCode as keyof typeof LEAVE_TYPE_LABELS] ??
      state.leaveTypeCode
    )
  }, [state.leaveTypeCode])

  const handleSubjectChange = useCallback((value: string) => {
    setMailSubject(value.slice(0, LEAVE_APPLY_MAIL_SUBJECT_MAX_LENGTH))
  }, [])

  const hasSubject = Boolean(mailSubject.trim())
  const subjectError =
    emailLayout && validationAttempted && !hasSubject ? 'Subject is required.' : null

  const handlePrimary = async () => {
    const normalizedSubject = emailLayout ? normalizeLeaveMailSubject(mailSubject) : ''
    const outcome = await onSubmit({
      ...state.submitPayload,
      ...(emailLayout ? { mailSubject: normalizedSubject, requireMailSubject: true as const } : {}),
    })
    if (outcome === false) return
    resetForm()
    onOpenChange(false)
  }

  const displayPreview = useMemo(
    () => applyLeaveDisplayPreview(state.preview, validationAttempted),
    [state.preview, validationAttempted],
  )
  const displayErrorCount = displayPreview?.errors.length ?? 0
  const hasReason = Boolean(state.reason.trim())
  const primaryDisabled =
    !state.preview || displayErrorCount > 0 || !hasReason || (emailLayout && !hasSubject)

  const markValidationAttempted = useCallback(() => setValidationAttempted(true), [])

  const focusDatesSection = useCallback(() => {
    document
      .getElementById('apply-leave-dates-section')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    requestAnimationFrame(() => document.getElementById('from-date')?.focus())
  }, [])

  const focusReasonSection = useCallback(() => {
    document
      .getElementById('apply-leave-notes-section')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    requestAnimationFrame(() => document.getElementById('leave-reason')?.focus())
  }, [])

  const focusSubjectField = useCallback(() => {
    document
      .getElementById('leave-mail-subject')
      ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    requestAnimationFrame(() => document.getElementById('leave-mail-subject')?.focus())
  }, [])

  const footerStatus = useMemo(
    () =>
      applyLeaveDialogFooterStatus({
        hasDates: state.hasDates,
        hasReason,
        hasSubject,
        requireSubject: emailLayout,
        preview: state.preview,
        validationAttempted,
      }),
    [emailLayout, hasReason, hasSubject, state.hasDates, state.preview, validationAttempted],
  )

  const submitDisabledTitle = useMemo(
    () =>
      primaryDisabled
        ? applyLeaveSubmitDisabledTitle({
            hasDates: state.hasDates,
            hasReason,
            hasSubject,
            requireSubject: emailLayout,
            preview: state.preview,
            validationAttempted,
          })
        : undefined,
    [
      emailLayout,
      hasReason,
      hasSubject,
      primaryDisabled,
      state.hasDates,
      state.preview,
      validationAttempted,
    ],
  )

  const handleDisabledSubmit = useCallback(() => {
    markValidationAttempted()
    if (!state.hasDates) {
      focusDatesSection()
      return
    }
    if (emailLayout && !hasSubject) {
      focusSubjectField()
      return
    }
    if (!hasReason) focusReasonSection()
  }, [
    emailLayout,
    focusDatesSection,
    focusReasonSection,
    focusSubjectField,
    hasReason,
    hasSubject,
    markValidationAttempted,
    state.hasDates,
  ])

  const subtitleId = onBehalf ? 'apply-on-behalf-subtitle' : 'apply-leave-subtitle'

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
    halfDayAllowedByPolicy: state.halfDayAllowedByPolicy,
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
      hasSubject={hasSubject}
      showSubjectStep={emailLayout}
      onBehalf={onBehalf}
      submitterName={submitterName}
      layout={emailLayout ? 'rail' : 'classic'}
      composeSubject={emailLayout && hasSubject ? mailSubject.trim() : undefined}
      notifyToEmpty={
        emailLayout ? leaveComposeNotifyToEmpty(composePreview, composePreviewLoading) : false
      }
      notifyLoadError={emailLayout ? composePreviewError : null}
      notifyWorkflow={emailLayout}
      notifyTo={emailLayout ? (composePreview?.to ?? null) : undefined}
      notifyToLoading={emailLayout ? Boolean(composePreviewLoading) : undefined}
      emailPreview={
        emailLayout
          ? {
              applicantName: employee.name,
              reason: state.reason,
              leaveTypeName: leaveTypeLabel ?? 'Leave',
              leaveTypeCode: state.leaveTypeCode || '—',
              fromDate: state.fromDate,
              toDate: state.toDate,
              portion: state.portion,
              totalDays: displayPreview?.daysCounted ?? null,
            }
          : null
      }
    />
  )

  return (
    <LeaveDialogRoot open={open} onOpenChange={handleOpenChange}>
      <LeaveDialogContent
        size="xl"
        describedBy={subtitleId}
        className={cn(
          'max-h-[min(90vh,calc(100dvh-2rem))]',
          emailLayout &&
            'max-lg:top-auto max-lg:right-0 max-lg:bottom-0 max-lg:left-0 max-lg:max-h-[min(94dvh,calc(100dvh-3.25rem))] max-lg:w-full max-lg:max-w-none max-lg:translate-x-0 max-lg:translate-y-0 max-lg:rounded-b-none max-lg:rounded-t-2xl',
        )}
      >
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
              ? 'Write your message, confirm leave details, and check the email preview before sending.'
              : onBehalf
                ? 'Select an employee, then complete leave type, dates, and reason.'
                : 'Select a leave type, set your dates, then add a short reason.'
          }
          subtitleId={subtitleId}
          icon={onBehalf ? UserRound : CalendarPlus}
        />
        {wfhAvailable ? (
          <div className="flex shrink-0 border-b border-hrms-border bg-white px-4 py-2 sm:px-6">
            <div
              role="tablist"
              aria-label="Request type"
              className="inline-flex rounded-xl bg-hrms-muted-bg p-1"
            >
              {(
                [
                  { value: 'leave', label: 'Leave', icon: CalendarPlus },
                  { value: 'wfh', label: 'Work from home', icon: House },
                ] as const
              ).map((option) => (
                <button
                  key={option.value}
                  type="button"
                  role="tab"
                  aria-selected={requestKind === option.value}
                  onClick={() => setRequestKind(option.value)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors',
                    requestKind === option.value
                      ? 'bg-white text-hrms-navy shadow-sm'
                      : 'text-hrms-text-muted hover:text-hrms-navy',
                  )}
                >
                  <option.icon className="h-4 w-4" aria-hidden />
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        ) : null}
        {wfhAvailable && requestKind === 'wfh' ? (
          <ApplyWfhPanel
            onSubmitted={() => {
              onWfhSubmitted?.()
              handleOpenChange(false)
            }}
          />
        ) : (
          <>
            <LeaveDialogBody
              className={cn(
                'flex min-h-0 flex-1 flex-col bg-hrms-muted-bg/25 p-0',
                emailLayout ? 'max-lg:overflow-y-auto lg:overflow-hidden' : 'overflow-hidden',
              )}
            >
              <div
                className={cn(
                  'grid min-w-0 grid-cols-1',
                  emailLayout
                    ? 'max-lg:auto-rows-auto lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1.35fr)_minmax(280px,0.9fr)] lg:items-stretch'
                    : 'min-h-0 flex-1 items-stretch lg:grid-cols-[1.15fr_1fr]',
                )}
              >
                {emailLayout ? (
                  <ApplyLeaveComposeCard
                    chrome={
                      <>
                        <ApplyLeaveComposeHeader
                          enabled
                          preview={composePreview}
                          subject={mailSubject}
                          onSubjectChange={handleSubjectChange}
                          subjectRequired
                          subjectError={subjectError}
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
                    'min-w-0 border-t border-hrms-border/70 bg-hrms-muted-bg/20 lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain lg:border-t-0 lg:border-l',
                    emailLayout
                      ? 'p-3 sm:p-5'
                      : 'min-h-0 overflow-y-auto overscroll-contain bg-hrms-muted-bg/30 p-5',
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
                  {footerStatus.jumpTo === 'subject' ? (
                    <button
                      type="button"
                      className="font-semibold text-hrms-primary underline-offset-2 hover:underline"
                      onClick={focusSubjectField}
                    >
                      Go to subject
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
                  primaryLabel={
                    emailLayout
                      ? onBehalf
                        ? 'Send on behalf'
                        : 'Send email'
                      : onBehalf
                        ? 'Send on behalf'
                        : 'Send request'
                  }
                  loading={saving}
                  primaryDisabled={primaryDisabled}
                  primaryDisabledTitle={submitDisabledTitle}
                  onDisabledPrimaryPress={handleDisabledSubmit}
                  onPrimary={() => void handlePrimary()}
                />
              </div>
            </LeaveDialogFooter>
          </>
        )}
        <LeaveDialogCloseButton />
      </LeaveDialogContent>
    </LeaveDialogRoot>
  )
}

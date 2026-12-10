import type { LeaveValidationResult } from './validateLeaveRequest'
import { applyLeavePreviewErrorsForDisplay } from './applyLeaveValidationDisplay'

export type ApplyLeaveFooterJump = 'dates' | 'reason' | 'subject'

export type ApplyLeaveFooterStatus = {
  message: string
  tone: 'muted' | 'warning' | 'error' | 'success'
  jumpTo?: ApplyLeaveFooterJump
}

export function applyLeaveDialogFooterStatus(input: {
  hasDates: boolean
  hasReason: boolean
  hasSubject?: boolean
  requireSubject?: boolean
  preview: LeaveValidationResult | null
  validationAttempted?: boolean
}): ApplyLeaveFooterStatus {
  const {
    hasDates,
    hasReason,
    hasSubject = true,
    requireSubject = false,
    preview,
    validationAttempted = false,
  } = input
  const displayErrors = applyLeavePreviewErrorsForDisplay(preview?.errors ?? [], validationAttempted)
  const errorCount = displayErrors.length
  const warningCount = preview?.warnings.length ?? 0

  if (errorCount > 0) {
    return {
      message:
        errorCount === 1
          ? 'Fix the error in the preview before submitting.'
          : `Fix ${errorCount} errors in the preview before submitting.`,
      tone: 'error',
      jumpTo: displayErrors.some((e) => e.toLowerCase().includes('reason')) ? 'reason' : undefined,
    }
  }
  if (!hasDates) {
    return { message: 'Set from and to dates in the Dates section.', tone: 'muted', jumpTo: 'dates' }
  }
  if (requireSubject && !hasSubject) {
    return { message: 'Enter an email subject before sending.', tone: 'muted', jumpTo: 'subject' }
  }
  if (!hasReason) {
    return { message: 'Add a short reason in Notes to enable submit.', tone: 'muted', jumpTo: 'reason' }
  }
  if (warningCount > 0) {
    return {
      message: 'Warnings shown — you can submit after you have reviewed them.',
      tone: 'warning',
    }
  }
  return { message: 'Ready to submit.', tone: 'success' }
}

export function applyLeaveSubmitDisabledTitle(input: {
  hasDates: boolean
  hasReason: boolean
  hasSubject?: boolean
  requireSubject?: boolean
  preview: LeaveValidationResult | null
  validationAttempted?: boolean
}): string | undefined {
  const {
    hasDates,
    hasReason,
    hasSubject = true,
    requireSubject = false,
    preview,
    validationAttempted = false,
  } = input
  const displayErrors = applyLeavePreviewErrorsForDisplay(preview?.errors ?? [], validationAttempted)
  if (displayErrors[0]) return displayErrors[0]
  if (!hasDates) return 'Choose from and to dates'
  if (requireSubject && !hasSubject) return 'Subject is required'
  if (!hasReason) return 'Reason is required'
  if (!preview) return 'Complete leave details'
  return undefined
}
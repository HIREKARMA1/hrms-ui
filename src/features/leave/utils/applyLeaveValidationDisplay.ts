import type { LeaveValidationResult } from './validateLeaveRequest'

export const APPLY_LEAVE_REASON_REQUIRED = 'Reason is required.'

export function isApplyLeaveReasonRequiredError(message: string): boolean {
  return message.trim().toLowerCase() === APPLY_LEAVE_REASON_REQUIRED.toLowerCase()
}

/** Hides “reason required” from preview/footer until the user tries to submit or blurs the field. */
export function applyLeavePreviewErrorsForDisplay(
  errors: string[],
  validationAttempted: boolean,
): string[] {
  if (validationAttempted) return errors
  return errors.filter((item) => !isApplyLeaveReasonRequiredError(item))
}

export function applyLeaveDisplayPreview(
  preview: LeaveValidationResult | null,
  validationAttempted: boolean,
): LeaveValidationResult | null {
  if (!preview) return null
  const errors = applyLeavePreviewErrorsForDisplay(preview.errors, validationAttempted)
  return { ...preview, errors }
}
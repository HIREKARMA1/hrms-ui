/** Max length for custom leave notification subject (matches server applyLeaveSchema). */
export const LEAVE_APPLY_MAIL_SUBJECT_MAX_LENGTH = 250

export function normalizeLeaveMailSubject(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim()
}
import type { LeaveTypePolicy } from '../types/leaveSettings'

const UNPAID_CODES = new Set(['LWP', 'LOP'])

export function isUnpaidLeaveTypeCode(code: string): boolean {
  return UNPAID_CODES.has(code.trim().toUpperCase())
}

/** Paid catalog type with no available balance — extra days may go to loss of pay. */
export function showZeroPaidBalanceHint(
  policy: LeaveTypePolicy | undefined,
  leaveTypeCode: string,
  available: number | null,
): boolean {
  if (available === null || available > 0) return false
  if (!policy?.paid) return false
  if (isUnpaidLeaveTypeCode(leaveTypeCode)) return false
  return true
}
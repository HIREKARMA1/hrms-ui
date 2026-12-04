import type { BackendGrantMode, UpdateLeavePolicyDefaultBody } from '../api/leaveApi.types'
import type { LeaveTypeOption } from '../api/leaveMappers'

export type EntitlementDefaultFormState = {
  grantMode: BackendGrantMode
  annualEntitlement: string
  monthlyAccrualAmount: string
  isActive: boolean
}

/** Starting values when the server has no company default row for this leave type yet. */
export function emptyEntitlementFormForLeaveType(type: Pick<LeaveTypeOption, 'isPaid'>): EntitlementDefaultFormState {
  if (!type.isPaid) {
    return {
      grantMode: 'ANNUAL_GRANT',
      annualEntitlement: '0',
      monthlyAccrualAmount: '0',
      isActive: true,
    }
  }
  return {
    grantMode: 'MONTHLY_ACCRUAL',
    annualEntitlement: '12',
    monthlyAccrualAmount: '1',
    isActive: true,
  }
}

export function entitlementFormFromDefault(defaultRow: {
  grantMode: BackendGrantMode
  annualEntitlement: number
  monthlyAccrualAmount: number
  isActive: boolean
}): EntitlementDefaultFormState {
  return {
    grantMode: defaultRow.grantMode,
    annualEntitlement: String(defaultRow.annualEntitlement),
    monthlyAccrualAmount: String(defaultRow.monthlyAccrualAmount),
    isActive: defaultRow.isActive,
  }
}

function parseNonNegative(value: string): number | null {
  const trimmed = value.trim()
  if (!trimmed) return null
  const n = Number(trimmed)
  if (!Number.isFinite(n) || n < 0) return null
  return n
}

export function validateEntitlementDefaultForm(
  form: EntitlementDefaultFormState,
): { ok: true; body: UpdateLeavePolicyDefaultBody } | { ok: false; error: string } {
  const annual = parseNonNegative(form.annualEntitlement)
  const monthly = parseNonNegative(form.monthlyAccrualAmount)
  if (annual == null || annual > 365) {
    return { ok: false, error: 'Annual entitlement must be a number from 0 to 365.' }
  }
  if (monthly == null || monthly > 31) {
    return { ok: false, error: 'Monthly accrual must be a number from 0 to 31.' }
  }
  if (form.grantMode === 'MONTHLY_ACCRUAL' && monthly <= 0) {
    return { ok: false, error: 'Monthly accrual must be greater than 0 for monthly accrual mode.' }
  }
  return {
    ok: true,
    body: {
      annualEntitlement: annual,
      monthlyAccrualAmount: monthly,
      grantMode: form.grantMode,
      isActive: form.isActive,
    },
  }
}
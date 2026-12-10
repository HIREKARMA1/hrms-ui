import { isDateOnly } from '../api/leaveMappers'
import type { BackendGrantMode } from '../api/leaveApi.types'
import type { AssignEmployeeLeavePolicyBody } from '../types/api/employeeLeavePolicyMutations.types'
import type { AssignedLeavePolicyTableRow } from '../types/api/employeeLeavePolicyList.types'
import type { AssignPolicyBodyResult } from './buildEmployeeLeavePolicyBody'

const GRANT_MODES: BackendGrantMode[] = ['MONTHLY_ACCRUAL', 'ANNUAL_GRANT']

/**
 * Deactivates an existing employee leave policy via POST /employee-leave-policies
 * (upsert with isActive: false). Preserves accrual history on the server.
 */
export function buildDeactivateEmployeeLeavePolicyBody(
  employeeId: string,
  row: AssignedLeavePolicyTableRow,
): AssignPolicyBodyResult {
  const leaveTypeId = row.leaveTypeId?.trim()
  if (!leaveTypeId) {
    return { ok: false, error: 'Cannot remove: leave type id is missing for this row.' }
  }
  if (row.year == null || !Number.isInteger(row.year)) {
    return { ok: false, error: 'Cannot remove: policy year is missing.' }
  }
  const effectiveFrom = row.effectiveFrom?.trim()
  if (!effectiveFrom || !isDateOnly(effectiveFrom)) {
    return { ok: false, error: 'Cannot remove: policy effective date is missing or invalid.' }
  }

  const base: AssignEmployeeLeavePolicyBody = {
    employeeId,
    leaveTypeId,
    year: row.year,
    effectiveFrom,
    isActive: false,
  }

  const effectiveTo = row.effectiveTo?.trim()
  if (effectiveTo) {
    if (!isDateOnly(effectiveTo)) {
      return { ok: false, error: 'Cannot remove: policy end date is invalid.' }
    }
    if (effectiveTo < effectiveFrom) {
      return { ok: false, error: 'Cannot remove: policy end date is before start date.' }
    }
    base.effectiveTo = effectiveTo
  }

  if (row.useCompanyDefaults) {
    return { ok: true, body: { ...base, useCompanyDefaults: true } }
  }

  const grantMode = row.grantModeRaw
  if (!grantMode || !GRANT_MODES.includes(grantMode)) {
    return { ok: false, error: 'Cannot remove: grant mode is missing for this policy.' }
  }

  const annual = row.annualEntitlement
  const monthly = row.monthlyAccrualAmount
  if (typeof annual !== 'number' || !Number.isFinite(annual) || annual < 0) {
    return { ok: false, error: 'Cannot remove: annual entitlement is missing.' }
  }
  if (typeof monthly !== 'number' || !Number.isFinite(monthly) || monthly < 0) {
    return { ok: false, error: 'Cannot remove: monthly accrual is missing.' }
  }

  return {
    ok: true,
    body: {
      ...base,
      useCompanyDefaults: false,
      grantMode,
      annualEntitlement: annual,
      monthlyAccrualAmount: monthly,
    },
  }
}
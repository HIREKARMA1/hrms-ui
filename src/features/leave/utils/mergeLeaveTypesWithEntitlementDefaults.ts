import type { BackendLeavePolicyDefault } from '../api/leaveApi.types'
import type { LeaveTypeOption } from '../api/leaveMappers'

export type LeaveTypeWithEntitlementRow = {
  type: LeaveTypeOption
  default: BackendLeavePolicyDefault | null
}

/** Active catalog types joined to company entitlement defaults by leaveTypeId. */
export function mergeActiveLeaveTypesWithDefaults(
  types: LeaveTypeOption[],
  defaults: BackendLeavePolicyDefault[] | undefined,
): LeaveTypeWithEntitlementRow[] {
  const byTypeId = new Map((defaults ?? []).map((row) => [row.leaveTypeId, row]))
  return types
    .filter((type) => type.isActive)
    .map((type) => ({ type, default: byTypeId.get(type.id) ?? null }))
    .sort((a, b) => a.type.code.localeCompare(b.type.code))
}
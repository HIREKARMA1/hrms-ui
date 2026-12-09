/**
 * Team leave requests already approved or rejected (manager Approvals history).
 */

import type { LeaveRequest } from '../types/leaveRequest'
import type { LeaveSnapshot } from '../services/leaveService'
import { employeeInManagerApprovalTeam } from './managerTeam'

function decidedAtIso(row: LeaveRequest): string {
  const step = [...(row.steps ?? [])]
    .reverse()
    .find((item) => item.kind === 'approval' || item.kind === 'rejection')
  return (step?.at ?? row.appliedOn).slice(0, 10)
}

export function managerTeamDecidedLeaveRequests(
  requests: readonly LeaveRequest[],
  snapshot: LeaveSnapshot,
  managerId: string,
  maxRows = 30,
): LeaveRequest[] {
  return requests
    .filter((item) => {
      if (item.employeeId === managerId) return false
      if (item.status !== 'Approved' && item.status !== 'Rejected') return false
      return employeeInManagerApprovalTeam(snapshot, item.employeeId, managerId)
    })
    .sort((a, b) => decidedAtIso(b).localeCompare(decidedAtIso(a)) || b.appliedOn.localeCompare(a.appliedOn))
    .slice(0, maxRows)
}

export function formatLeaveDecisionDate(row: LeaveRequest): string {
  return decidedAtIso(row)
}
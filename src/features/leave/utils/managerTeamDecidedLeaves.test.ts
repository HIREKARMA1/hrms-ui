import { describe, expect, it } from 'vitest'

import type { LeaveSnapshot } from '../services/leaveService'
import type { LeaveRequest } from '../types/leaveRequest'

import { managerTeamDecidedLeaveRequests } from './managerTeamDecidedLeaves'

function req(partial: Partial<LeaveRequest> & Pick<LeaveRequest, 'id' | 'employeeId' | 'status'>): LeaveRequest {
  return {
    leaveTypeCode: 'CL',
    fromDate: '2026-12-08',
    toDate: '2026-12-08',
    days: 1,
    segments: [],
    reason: '—',
    appliedOn: '2026-12-08',
    currentLevel: null,
    currentStepLabel: partial.status,
    escalated: false,
    steps: [],
    ...partial,
  }
}

const snapshot = {
  employees: [
    { id: 'mgr-1', name: 'Akash', managerId: null, department: 'IT' },
    { id: 'emp-1', name: 'Nitish', managerId: 'mgr-1', department: 'IT' },
  ],
} as unknown as LeaveSnapshot

describe('managerTeamDecidedLeaveRequests', () => {
  it('returns approved and rejected direct reports, not pending or self', () => {
    const rows = managerTeamDecidedLeaveRequests(
      [
        req({ id: 'lv-1', employeeId: 'emp-1', status: 'Approved', steps: [{ id: 's', kind: 'approval', at: '2026-12-09', actorId: 'mgr-1', actorName: 'Akash' }] }),
        req({ id: 'lv-2', employeeId: 'emp-1', status: 'Rejected' }),
        req({ id: 'lv-3', employeeId: 'emp-1', status: 'Pending' }),
        req({ id: 'lv-4', employeeId: 'mgr-1', status: 'Approved' }),
      ],
      snapshot,
      'mgr-1',
    )
    expect(rows.map((r) => r.id)).toEqual(['lv-1', 'lv-2'])
  })
})
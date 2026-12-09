/**
 * Read-only team leave decisions for the manager Approvals tab.
 */

import { Card, CardContent } from '@/components/ui/card'

import type { LeaveRequest } from '../../types/leaveRequest'
import { formatLeaveDecisionDate } from '../../utils/managerTeamDecidedLeaves'
import { formatDate } from '../../utils/formatDate'
import { LeaveStatusPill } from '../LeaveStatusPill'
import { LeaveTypeChip } from '../LeaveTypeChip'
import { LeaveEmptyState } from '../shared/LeaveEmptyState'
import { RowLinkButton } from '../shared/LeaveRowActions'
import { LEAVE_TABLE_ROW, LEAVE_TABLE_THEAD } from '../shared/leaveUi'
import { LEAVE_TABLE_BASE, leaveTdClass, leaveThClass } from '../shared/leaveTableLayout'

type ApprovalsDecidedLeaveTableProps = {
  rows: LeaveRequest[]
  employeeName: (id: string) => string
  onView: (row: LeaveRequest) => void
  loading?: boolean
}

export function ApprovalsDecidedLeaveTable({
  rows,
  employeeName,
  onView,
  loading,
}: ApprovalsDecidedLeaveTableProps) {
  if (loading) {
    return <p className="text-xs text-hrms-text-muted">Loading recent decisions…</p>
  }
  if (rows.length === 0) {
    return (
      <Card>
        <CardContent className="p-0">
          <LeaveEmptyState message="No approved or rejected team leave yet. Decisions appear here after you action requests." />
        </CardContent>
      </Card>
    )
  }
  return (
    <Card>
      <CardContent className="min-w-0 overflow-x-auto p-0">
        <table className={LEAVE_TABLE_BASE}>
          <thead className={LEAVE_TABLE_THEAD}>
            <tr>
              <th className={leaveThClass('left')}>Employee</th>
              <th className={leaveThClass('left')}>Type</th>
              <th className={leaveThClass('left')}>Dates</th>
              <th className={leaveThClass('right')}>Days</th>
              <th className={leaveThClass('left')}>Decision</th>
              <th className={leaveThClass('left')}>Decided</th>
              <th className={leaveThClass('right')}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.id}
                className={LEAVE_TABLE_ROW}
                tabIndex={0}
                onClick={() => onView(row)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    onView(row)
                  }
                }}
              >
                <td className={leaveTdClass('left')}>{employeeName(row.employeeId)}</td>
                <td className={leaveTdClass('left', 'font-normal')}>
                  <LeaveTypeChip code={row.leaveTypeCode} abbreviated />
                </td>
                <td className={leaveTdClass('left', 'font-normal')}>
                  {formatDate(row.fromDate)} – {formatDate(row.toDate)}
                </td>
                <td className={leaveTdClass('right', 'font-normal')}>{row.days}</td>
                <td className={leaveTdClass('left', 'font-normal')}>
                  <LeaveStatusPill status={row.status} />
                </td>
                <td className={leaveTdClass('left', 'font-normal')}>
                  {formatDate(formatLeaveDecisionDate(row))}
                </td>
                <td className="px-4 py-3 text-right" onClick={(event) => event.stopPropagation()}>
                  <RowLinkButton onClick={() => onView(row)}>View</RowLinkButton>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  )
}
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { SmoothRefreshButton, SmoothRefreshFrame, useSmoothRefresh } from '@/components/ui/smooth-refresh'
import { Textarea } from '@/components/ui/textarea'
import type { AttendanceRegularizationRequestRecord } from '../../types/api/attendanceRegularization.types'
import { formatAttendanceDate } from '../../utils/attendanceReportDisplay'
import { formatRegularizationCreatedAt, formatRegularizationTypeLabel } from '../../utils/regularizationDisplay'

type Props = {
  title: string
  items: AttendanceRegularizationRequestRecord[]
  loading?: boolean
  error?: string | null
  canReview?: boolean
  busyId?: string | null
  onRefresh?: () => void
  onReview?: (id: string, decision: 'APPROVE' | 'REJECT', reason?: string) => void
}

export function AttendanceRegularizationRequestList({
  title,
  items,
  loading = false,
  error,
  canReview = false,
  busyId,
  onRefresh,
  onReview,
}: Props) {
  const [rejectId, setRejectId] = useState<string | null>(null)
  const [rejectReason, setRejectReason] = useState('')
  const refresh = useSmoothRefresh()

  return (
    <SmoothRefreshFrame
      refreshing={refresh.isRefreshing}
      className="overflow-x-auto rounded-2xl border border-border-soft bg-white shadow-sm"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border-soft px-5 py-4">
        <div>
          <h2 className="text-base font-semibold text-navy">{title}</h2>
          {canReview ? <p className="mt-1 text-xs text-text-secondary">Review employee and HR requests before attendance is updated.</p> : null}
        </div>
        {onRefresh ? (
          <SmoothRefreshButton
            size="sm"
            isRefreshing={refresh.isRefreshing}
            onRefresh={() => void refresh.run(() => onRefresh())}
          />
        ) : null}
      </header>
      {error ? <p className="p-4 text-sm text-rose-700">{error}</p> : null}
      {loading && items.length === 0 ? <p className="p-4 text-sm text-text-secondary">Loading requests…</p> : null}
      {!loading && items.length === 0 ? <p className="p-4 text-sm text-text-secondary">No requests found.</p> : null}
      {items.length > 0 ? (
        <table className="w-full min-w-[850px] text-left text-sm">
          <thead className="bg-muted-bg/70 text-text-secondary">
            <tr>
              <th className="px-3 py-3 font-medium">Employee</th>
              <th className="px-3 py-3 font-medium">Date</th>
              <th className="px-3 py-3 font-medium">Issue</th>
              <th className="px-3 py-3 font-medium">Request reason</th>
              <th className="px-3 py-3 font-medium">Raised by</th>
              <th className="px-3 py-3 font-medium">Status</th>
              {canReview ? <th className="px-3 py-3 font-medium">Review</th> : null}
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} className="border-t border-border-soft align-top">
                <td className="px-3 py-3">
                  <div className="font-medium text-navy">{item.employeeName || item.employeeCode}</div>
                  <div className="text-xs text-text-secondary">{item.employeeCode}</div>
                </td>
                <td className="px-3 py-3 text-text-secondary">{formatAttendanceDate(item.date)}</td>
                <td className="px-3 py-3 text-text-secondary">
                  {formatRegularizationTypeLabel(item.type)}
                  <div className="text-xs">{item.minutesAtRequest} min at request</div>
                </td>
                <td className="max-w-[220px] whitespace-normal px-3 py-3 text-text-secondary">{item.reason}</td>
                <td className="px-3 py-3 text-text-secondary">
                  {item.requestedBy.name}
                  <div className="text-xs">{formatRegularizationCreatedAt(item.requestedAt)}</div>
                </td>
                <td className="px-3 py-3">
                  <span className={`rounded-full px-2 py-1 text-xs font-semibold ${
                    item.status === 'APPROVED'
                      ? 'bg-emerald-50 text-emerald-700'
                      : item.status === 'REJECTED'
                        ? 'bg-rose-50 text-rose-700'
                        : 'bg-amber-50 text-amber-700'
                  }`}>{item.status}</span>
                  {item.reviewReason ? <div className="mt-1 max-w-40 text-xs text-text-secondary">{item.reviewReason}</div> : null}
                </td>
                {canReview ? (
                  <td className="min-w-52 px-3 py-3">
                    {item.status === 'PENDING' ? (
                      rejectId === item.id ? (
                        <div className="space-y-2">
                          <Textarea
                            aria-label="Rejection reason"
                            placeholder="Reason for rejection (at least 3 characters)"
                            value={rejectReason}
                            onChange={(event) => setRejectReason(event.target.value)}
                          />
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="danger"
                              disabled={busyId === item.id || rejectReason.trim().length < 3}
                              onClick={() => onReview?.(item.id, 'REJECT', rejectReason.trim())}
                            >Reject</Button>
                            <Button size="sm" variant="outline" onClick={() => { setRejectId(null); setRejectReason('') }}>Cancel</Button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex gap-2">
                          <Button size="sm" disabled={busyId === item.id} onClick={() => onReview?.(item.id, 'APPROVE')}>Approve</Button>
                          <Button size="sm" variant="outline" disabled={busyId === item.id} onClick={() => { setRejectId(item.id); setRejectReason('') }}>Reject</Button>
                        </div>
                      )
                    ) : (
                      <span className="text-xs text-text-secondary">
                        {item.reviewedBy?.name ?? 'Reviewed'}
                        {item.reviewedAt ? ` · ${formatRegularizationCreatedAt(item.reviewedAt)}` : ''}
                      </span>
                    )}
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
    </SmoothRefreshFrame>
  )
}

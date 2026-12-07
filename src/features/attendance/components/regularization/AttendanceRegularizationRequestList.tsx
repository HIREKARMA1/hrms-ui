import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { SmoothRefreshButton, SmoothRefreshFrame, useSmoothRefresh } from '@/components/ui/smooth-refresh'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import type { AttendanceRegularizationRequestRecord } from '../../types/api/attendanceRegularization.types'
import { formatAttendanceDate } from '../../utils/attendanceReportDisplay'
import {
  formatRegularizationCreatedAt,
  formatRegularizationTypeLabel,
} from '../../utils/regularizationDisplay'

type Props = {
  title: string
  items: AttendanceRegularizationRequestRecord[]
  loading?: boolean
  error?: string | null
  canReview?: boolean
  busyId?: string | null
  onRefresh?: () => void
  onReview?: (id: string, decision: 'APPROVE' | 'REJECT', reason?: string) => void
  /** Employee "my requests" uses simpler columns; review keeps employee + actions. */
  variant?: 'mine' | 'review'
}

function statusBadgeClass(status: string): string {
  if (status === 'APPROVED') return 'bg-emerald-50 text-emerald-700'
  if (status === 'REJECTED') return 'bg-rose-50 text-rose-700'
  return 'bg-amber-50 text-amber-800'
}

function RequestCard({
  item,
  canReview,
  busyId,
  rejectId,
  rejectReason,
  setRejectId,
  setRejectReason,
  onReview,
}: {
  item: AttendanceRegularizationRequestRecord
  canReview: boolean
  busyId?: string | null
  rejectId: string | null
  rejectReason: string
  setRejectId: (id: string | null) => void
  setRejectReason: (value: string) => void
  onReview?: (id: string, decision: 'APPROVE' | 'REJECT', reason?: string) => void
}) {
  return (
    <article className="rounded-2xl border border-border-soft bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <span className="rounded-full bg-muted-bg px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-text-secondary">
          {item.type || '—'}
        </span>
        <span
          className={cn(
            'rounded-full px-2.5 py-1 text-[11px] font-semibold',
            statusBadgeClass(item.status),
          )}
        >
          {item.status}
        </span>
      </div>

      {canReview ? (
        <p className="mt-3 text-sm font-medium text-navy">
          {item.employeeName || item.employeeCode}
          {item.employeeCode ? (
            <span className="ml-1 text-xs font-normal text-text-secondary">({item.employeeCode})</span>
          ) : null}
        </p>
      ) : null}

      <div className="mt-3 grid grid-cols-2 gap-3 text-xs text-text-secondary">
        <div>
          <p>Attendance date</p>
          <p className="mt-0.5 font-medium text-navy">{formatAttendanceDate(item.date)}</p>
        </div>
        <div>
          <p>Submitted on</p>
          <p className="mt-0.5 font-medium text-navy">
            {formatRegularizationCreatedAt(item.requestedAt)}
          </p>
        </div>
      </div>

      <p className="mt-3 text-sm leading-relaxed text-text-secondary">{item.reason || '—'}</p>

      {item.reviewReason ? (
        <p className="mt-2 text-xs text-text-secondary">Review note: {item.reviewReason}</p>
      ) : null}

      {canReview && item.status === 'PENDING' ? (
        <div className="mt-3 border-t border-border-soft pt-3">
          {rejectId === item.id ? (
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
                >
                  Reject
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setRejectId(null)
                    setRejectReason('')
                  }}
                >
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex gap-2">
              <Button
                size="sm"
                className="bg-teal text-white hover:bg-teal/90"
                disabled={busyId === item.id}
                onClick={() => onReview?.(item.id, 'APPROVE')}
              >
                Approve
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={busyId === item.id}
                onClick={() => {
                  setRejectId(item.id)
                  setRejectReason('')
                }}
              >
                Reject
              </Button>
            </div>
          )}
        </div>
      ) : null}
    </article>
  )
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
  variant,
}: Props) {
  const [rejectId, setRejectId] = useState<string | null>(null)
  const [rejectReason, setRejectReason] = useState('')
  const refresh = useSmoothRefresh()
  const listVariant = variant ?? (canReview ? 'review' : 'mine')
  const showEmployee = listVariant === 'review'

  return (
    <SmoothRefreshFrame
      refreshing={refresh.isRefreshing}
      className="rounded-2xl border border-border-soft bg-white shadow-sm"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border-soft px-5 py-4">
        <div>
          <h2 className="text-base font-semibold text-navy">{title}</h2>
          {canReview ? (
            <p className="mt-1 text-xs text-text-secondary">
              Review employee and HR requests before attendance is updated.
            </p>
          ) : null}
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
      {loading && items.length === 0 ? (
        <p className="p-4 text-sm text-text-secondary">Loading requests…</p>
      ) : null}
      {!loading && items.length === 0 ? (
        <p className="p-4 text-sm text-text-secondary">No requests found.</p>
      ) : null}

      {items.length > 0 ? (
        <>
          {/* Mobile cards */}
          <div className="space-y-3 p-4 md:hidden">
            {items.map((item) => (
              <RequestCard
                key={item.id}
                item={item}
                canReview={canReview}
                busyId={busyId}
                rejectId={rejectId}
                rejectReason={rejectReason}
                setRejectId={setRejectId}
                setRejectReason={setRejectReason}
                onReview={onReview}
              />
            ))}
          </div>

          {/* Desktop table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-muted-bg/70 text-text-secondary">
                <tr>
                  {showEmployee ? <th className="px-4 py-3 font-medium">Employee</th> : null}
                  <th className="px-4 py-3 font-medium">Attendance Date</th>
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 font-medium">Reason</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Submitted On</th>
                  {canReview ? <th className="px-4 py-3 font-medium">Review</th> : null}
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id} className="border-t border-border-soft align-top">
                    {showEmployee ? (
                      <td className="px-4 py-3">
                        <div className="font-medium text-navy">
                          {item.employeeName || item.employeeCode}
                        </div>
                        <div className="text-xs text-text-secondary">{item.employeeCode}</div>
                      </td>
                    ) : null}
                    <td className="px-4 py-3 text-text-secondary">
                      {formatAttendanceDate(item.date)}
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-muted-bg px-2 py-1 text-[11px] font-semibold text-text-secondary">
                        {item.type || formatRegularizationTypeLabel(item.type)}
                      </span>
                    </td>
                    <td className="max-w-[260px] whitespace-normal px-4 py-3 text-text-secondary">
                      {item.reason}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          'rounded-full px-2.5 py-1 text-xs font-semibold',
                          statusBadgeClass(item.status),
                        )}
                      >
                        {item.status}
                      </span>
                      {item.reviewReason ? (
                        <div className="mt-1 max-w-40 text-xs text-text-secondary">
                          {item.reviewReason}
                        </div>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-text-secondary">
                      {formatRegularizationCreatedAt(item.requestedAt)}
                    </td>
                    {canReview ? (
                      <td className="min-w-52 px-4 py-3">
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
                                >
                                  Reject
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    setRejectId(null)
                                    setRejectReason('')
                                  }}
                                >
                                  Cancel
                                </Button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                className="bg-teal text-white hover:bg-teal/90"
                                disabled={busyId === item.id}
                                onClick={() => onReview?.(item.id, 'APPROVE')}
                              >
                                Approve
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={busyId === item.id}
                                onClick={() => {
                                  setRejectId(item.id)
                                  setRejectReason('')
                                }}
                              >
                                Reject
                              </Button>
                            </div>
                          )
                        ) : (
                          <span className="text-xs text-text-secondary">
                            {item.reviewedBy?.name ?? 'Reviewed'}
                            {item.reviewedAt
                              ? ` · ${formatRegularizationCreatedAt(item.reviewedAt)}`
                              : ''}
                          </span>
                        )}
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
    </SmoothRefreshFrame>
  )
}

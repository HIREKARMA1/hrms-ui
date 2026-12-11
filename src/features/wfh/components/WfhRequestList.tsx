import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

import type { WfhRequest } from '../types/wfh.types'
import {
  formatClockText,
  formatWfhRange,
  wfhDayCount,
  wfhStatusBadgeClass,
} from '../utils/wfhDisplay'

type Props = {
  title: string
  description?: string
  items: WfhRequest[]
  loading?: boolean
  error?: string | null
  /** `review`: employee column + approve / reject. `mine`: cancel pending requests. */
  variant: 'mine' | 'review'
  busyId?: string | null
  onApprove?: (id: string) => void
  onReject?: (id: string, reason: string) => void
  onCancel?: (id: string) => void
}

function ReviewActions({
  item,
  busyId,
  onApprove,
  onReject,
}: Pick<Props, 'busyId' | 'onApprove' | 'onReject'> & { item: WfhRequest }) {
  const [rejecting, setRejecting] = useState(false)
  const [reason, setReason] = useState('')
  const busy = busyId === item.id

  if (rejecting) {
    return (
      <div className="space-y-2">
        <Textarea
          aria-label="Rejection reason"
          placeholder="Reason for rejection (at least 3 characters)"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="danger"
            disabled={busy || reason.trim().length < 3}
            onClick={() => onReject?.(item.id, reason.trim())}
          >
            Reject
          </Button>
          <Button size="sm" variant="outline" onClick={() => setRejecting(false)}>
            Cancel
          </Button>
        </div>
      </div>
    )
  }
  return (
    <div className="flex gap-2">
      <Button
        size="sm"
        className="bg-teal text-white hover:bg-teal/90"
        disabled={busy}
        onClick={() => onApprove?.(item.id)}
      >
        Approve
      </Button>
      <Button size="sm" variant="outline" disabled={busy} onClick={() => setRejecting(true)}>
        Reject
      </Button>
    </div>
  )
}

function Actions(props: Props & { item: WfhRequest }) {
  const { item, variant, busyId, onCancel } = props
  if (item.status !== 'PENDING') {
    return item.reviewedBy ? (
      <span className="text-xs text-text-secondary">
        {item.status === 'APPROVED' ? 'Approved' : 'Reviewed'} by {item.reviewedBy.name}
      </span>
    ) : null
  }
  if (variant === 'review') return <ReviewActions {...props} />
  return onCancel ? (
    <Button size="sm" variant="outline" disabled={busyId === item.id} onClick={() => onCancel(item.id)}>
      Cancel request
    </Button>
  ) : null
}

function Times({ item }: { item: WfhRequest }) {
  if (!item.checkIn) return <span className="text-text-secondary">Web punch</span>
  return (
    <span>
      {formatClockText(item.checkIn)} – {formatClockText(item.checkOut)}
    </span>
  )
}

export function WfhRequestList(props: Props) {
  const { title, description, items, loading = false, error, variant } = props
  const review = variant === 'review'

  return (
    <section className="rounded-2xl border border-border-soft bg-white shadow-sm">
      <header className="border-b border-border-soft px-5 py-4">
        <h2 className="text-base font-semibold text-navy">{title}</h2>
        {description ? <p className="mt-1 text-xs text-text-secondary">{description}</p> : null}
      </header>

      {error ? <p className="p-4 text-sm text-rose-700">{error}</p> : null}
      {loading && items.length === 0 ? (
        <p className="p-4 text-sm text-text-secondary">Loading requests…</p>
      ) : null}
      {!loading && !error && items.length === 0 ? (
        <p className="p-4 text-sm text-text-secondary">No WFH requests found.</p>
      ) : null}

      {items.length > 0 ? (
        <>
          <div className="space-y-3 p-4 md:hidden">
            {items.map((item) => (
              <article key={item.id} className="rounded-2xl border border-border-soft p-4">
                <div className="flex items-start justify-between gap-3">
                  <span className="rounded-full bg-teal/10 px-2.5 py-1 text-[11px] font-semibold text-teal">
                    WFH · {wfhDayCount(item.startDate, item.endDate)} day(s)
                  </span>
                  <span
                    className={cn('rounded-full px-2.5 py-1 text-[11px] font-semibold', wfhStatusBadgeClass(item.status))}
                  >
                    {item.status}
                  </span>
                </div>
                {review ? (
                  <p className="mt-3 text-sm font-medium text-navy">
                    {item.employeeName}
                    <span className="ml-1 text-xs font-normal text-text-secondary">({item.employeeCode})</span>
                  </p>
                ) : null}
                <p className="mt-2 text-sm text-navy">{formatWfhRange(item)}</p>
                <p className="mt-1 text-xs text-text-secondary">
                  <Times item={item} />
                </p>
                <p className="mt-2 text-sm text-text-secondary">{item.reason}</p>
                {item.reviewReason ? (
                  <p className="mt-1 text-xs text-text-secondary">Note: {item.reviewReason}</p>
                ) : null}
                <div className="mt-3">
                  <Actions {...props} item={item} />
                </div>
              </article>
            ))}
          </div>

          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-muted-bg/70 text-text-secondary">
                <tr>
                  {review ? <th className="px-4 py-3 font-medium">Employee</th> : null}
                  <th className="px-4 py-3 font-medium">Dates</th>
                  <th className="px-4 py-3 font-medium">In / Out</th>
                  <th className="px-4 py-3 font-medium">Reason</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Action</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id} className="border-t border-border-soft align-top">
                    {review ? (
                      <td className="px-4 py-3">
                        <div className="font-medium text-navy">{item.employeeName}</div>
                        <div className="text-xs text-text-secondary">
                          {item.employeeCode}
                          {item.departmentName ? ` · ${item.departmentName}` : ''}
                        </div>
                      </td>
                    ) : null}
                    <td className="px-4 py-3 text-navy">
                      {formatWfhRange(item)}
                      <div className="text-xs text-text-secondary">
                        {wfhDayCount(item.startDate, item.endDate)} day(s)
                      </div>
                    </td>
                    <td className="px-4 py-3 text-text-secondary">
                      <Times item={item} />
                    </td>
                    <td className="max-w-[260px] whitespace-normal px-4 py-3 text-text-secondary">
                      {item.reason}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={cn('rounded-full px-2.5 py-1 text-xs font-semibold', wfhStatusBadgeClass(item.status))}
                      >
                        {item.status}
                      </span>
                      {item.reviewReason ? (
                        <div className="mt-1 max-w-40 text-xs text-text-secondary">{item.reviewReason}</div>
                      ) : null}
                    </td>
                    <td className="min-w-52 px-4 py-3">
                      <Actions {...props} item={item} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
    </section>
  )
}

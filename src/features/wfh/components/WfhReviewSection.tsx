import { useState } from 'react'

import { getApiErrorMessage } from '@/services/api/errors'

import {
  useApproveWfhRequestMutation,
  useListWfhRequestsForReviewQuery,
  useRejectWfhRequestMutation,
} from '../api/wfhApi'
import type { WfhRequestStatus } from '../types/wfh.types'
import { WfhRequestList } from './WfhRequestList'

const FILTERS: { value: WfhRequestStatus | 'ALL'; label: string }[] = [
  { value: 'PENDING', label: 'Pending' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'ALL', label: 'All' },
]

/** Manager / HR queue of work-from-home requests (Approvals and HR Requests tabs). */
export function WfhReviewSection({ onMessage }: { onMessage: (message: string) => void }) {
  const [status, setStatus] = useState<WfhRequestStatus | 'ALL'>('PENDING')
  const { data, isFetching, isError, error } = useListWfhRequestsForReviewQuery({
    ...(status === 'ALL' ? {} : { status }),
    limit: 100,
  })
  const [approve] = useApproveWfhRequestMutation()
  const [reject] = useRejectWfhRequestMutation()
  const [busyId, setBusyId] = useState<string | null>(null)

  const run = async (id: string, action: () => Promise<unknown>, success: string) => {
    setBusyId(id)
    try {
      await action()
      onMessage(success)
    } catch (err) {
      onMessage(getApiErrorMessage(err, 'Could not update the WFH request.'))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="WFH request status">
        {FILTERS.map((filter) => (
          <button
            key={filter.value}
            type="button"
            role="tab"
            aria-selected={status === filter.value}
            onClick={() => setStatus(filter.value)}
            className={
              status === filter.value
                ? 'rounded-full bg-teal px-3 py-1 text-xs font-semibold text-white'
                : 'rounded-full border border-border-soft bg-white px-3 py-1 text-xs font-medium text-text-secondary hover:bg-muted-bg'
            }
          >
            {filter.label}
          </button>
        ))}
      </div>
      <WfhRequestList
        title="Work from home requests"
        description="Approving lets the employee check in and out from the website on those days. Past-date requests carry the times worked."
        variant="review"
        items={data?.items ?? []}
        loading={isFetching}
        error={isError ? getApiErrorMessage(error, 'Could not load WFH requests.') : null}
        busyId={busyId}
        onApprove={(id) => void run(id, () => approve({ id }).unwrap(), 'WFH request approved.')}
        onReject={(id, reason) =>
          void run(id, () => reject({ id, reason }).unwrap(), 'WFH request rejected.')
        }
      />
    </div>
  )
}

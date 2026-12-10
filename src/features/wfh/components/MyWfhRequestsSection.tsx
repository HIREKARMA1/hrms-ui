import { useState } from 'react'

import { getApiErrorMessage } from '@/services/api/errors'

import { useCancelWfhRequestMutation, useListMyWfhRequestsQuery } from '../api/wfhApi'
import { WfhRequestList } from './WfhRequestList'

/** Employee's own WFH requests with cancel for pending ones (My Leave tab). */
export function MyWfhRequestsSection({ onMessage }: { onMessage?: (message: string) => void }) {
  const { data, isFetching, isError, error } = useListMyWfhRequestsQuery({ limit: 50 })
  const [cancelRequest] = useCancelWfhRequestMutation()
  const [busyId, setBusyId] = useState<string | null>(null)

  const cancel = async (id: string) => {
    setBusyId(id)
    try {
      await cancelRequest(id).unwrap()
      onMessage?.('WFH request cancelled.')
    } catch (err) {
      onMessage?.(getApiErrorMessage(err, 'Could not cancel the WFH request.'))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <WfhRequestList
      title="Work from home requests"
      description="Use Apply leave → Work from home to request WFH. Web check-in opens on approved days."
      variant="mine"
      items={data?.items ?? []}
      loading={isFetching}
      error={isError ? getApiErrorMessage(error, 'Could not load WFH requests.') : null}
      busyId={busyId}
      onCancel={(id) => void cancel(id)}
    />
  )
}

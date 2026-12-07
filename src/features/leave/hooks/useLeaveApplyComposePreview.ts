import { useGetLeaveComposePreviewQuery } from '../api/leaveApi'
import { isLeaveComposePreviewEndpointMissing } from '../utils/leaveComposePreview'

/** Server To/Cc preview for the apply dialog; hides itself when the API route is not deployed. */
export function useLeaveApplyComposePreview(employeeId: string, skip: boolean) {
  const query = useGetLeaveComposePreviewQuery(
    { employeeId },
    { skip: skip || !employeeId },
  )
  const endpointMissing =
    query.isError && isLeaveComposePreviewEndpointMissing(query.error)

  return {
    composePreviewEnabled: !skip && Boolean(employeeId) && !endpointMissing,
    composePreview: query.data,
    composePreviewLoading: query.isFetching && !endpointMissing,
    composePreviewError:
      query.isError && !endpointMissing
        ? 'Could not load notification recipients.'
        : null,
  }
}
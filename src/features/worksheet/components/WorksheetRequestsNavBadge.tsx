import { useGetWorksheetEditRequestSummaryQuery } from '../api/worksheetsApi'

/** Pending EOD edit request count for the sidebar "EOD requests" link. */
export function WorksheetRequestsNavBadge() {
  const { data } = useGetWorksheetEditRequestSummaryQuery(undefined, {
    pollingInterval: 120_000,
  })
  const pending = data?.pending ?? 0
  if (pending === 0) return null
  return (
    <span className="rounded-full bg-[#F59E0B] px-1.5 text-[11px] font-bold leading-5 text-white">
      {pending}
    </span>
  )
}

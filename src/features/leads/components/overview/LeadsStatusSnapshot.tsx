import { leadsCallStatusColor } from '../../constants/leadsOverviewStatusColors'
import { OVERVIEW_CARD, OVERVIEW_FOCUS, OVERVIEW_MOTION, OVERVIEW_TITLE } from './leadsOverviewUi'

type SnapshotRow = {
  status: string
  count: number
}

type LeadsStatusSnapshotProps = {
  rows: SnapshotRow[]
  onViewLeads?: () => void
}

export function LeadsStatusSnapshot({ rows, onViewLeads }: LeadsStatusSnapshotProps) {
  const visible = rows.filter((row) => row.count > 0)

  return (
    <section className={`${OVERVIEW_CARD} px-5 py-4`}>
      <div className="flex flex-wrap items-center gap-2">
        <h2 className={OVERVIEW_TITLE}>Status snapshot</h2>
        {onViewLeads ? (
          <button
            type="button"
            onClick={onViewLeads}
            className={`${OVERVIEW_MOTION} ${OVERVIEW_FOCUS} ml-auto text-[13px] font-semibold text-[#0F766E] hover:text-[#7055EB]`}
          >
            View leads
          </button>
        ) : null}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {visible.length === 0 ? (
          <p className="text-sm text-[#667085]">No call statuses yet.</p>
        ) : (
          visible.map((row, index) => {
            const dot = leadsCallStatusColor(row.status, index)
            return (
              <div
                key={row.status}
                className="flex h-[34px] items-center gap-2 rounded-full border border-[#E2E6EF] bg-white px-3"
              >
                <span
                  className="h-[9px] w-[9px] shrink-0 rounded-full"
                  style={{ backgroundColor: dot }}
                  aria-hidden
                />
                <span className="text-[13px] font-medium text-[#17213A]">{row.status}</span>
                <span className="text-[13px] font-bold tabular-nums text-[#667085]">
                  {row.count}
                </span>
              </div>
            )
          })
        )}
      </div>
    </section>
  )
}

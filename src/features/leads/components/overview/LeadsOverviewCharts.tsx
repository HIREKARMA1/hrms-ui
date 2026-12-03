import { leadsCallStatusColor } from '../../constants/leadsOverviewStatusColors'
import { OVERVIEW_FOCUS, OVERVIEW_MOTION } from './leadsOverviewUi'

type FunnelRow = { status: string; count: number }

export function LeadsPipelineFunnelCard({
  data,
  onStatusClick,
}: {
  data: FunnelRow[]
  onStatusClick?: () => void
}) {
  const rows = data.filter((row) => row.count > 0)
  const maxCount = Math.max(1, ...rows.map((row) => row.count))

  return (
    <div className="flex h-full min-h-[220px] flex-col">
      {rows.length === 0 ? (
        <p className="text-sm text-[#667085]">No status counts yet.</p>
      ) : (
        <ul className="space-y-3">
          {rows.map((row, index) => {
            const color = leadsCallStatusColor(row.status, index)
            const widthPct = row.count === 0 ? 0 : (row.count / maxCount) * 100
            return (
              <li key={row.status}>
                <div className="flex items-center gap-3">
                  <span
                    className="w-[120px] shrink-0 truncate text-[13px] text-[#667085]"
                    title={row.status}
                  >
                    {row.status}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="h-3.5 overflow-hidden rounded-full bg-[#EEF0F6]">
                      <button
                        type="button"
                        onClick={() => onStatusClick?.()}
                        className={`block h-full rounded-full ${OVERVIEW_MOTION} ${OVERVIEW_FOCUS} cursor-pointer hover:brightness-95`}
                        style={{
                          width: `${widthPct}%`,
                          backgroundColor: color,
                          minWidth: row.count > 0 ? '6px' : 0,
                        }}
                        aria-label={`${row.status}: ${row.count} leads`}
                      />
                    </div>
                  </div>
                  <span className="w-8 shrink-0 text-right text-[13px] font-bold tabular-nums text-[#17213A]">
                    {row.count}
                  </span>
                </div>
              </li>
            )
          })}
        </ul>
      )}
      <footer className="mt-auto border-t border-[#E2E6EF] pt-3">
        <p className="text-[12.5px] text-[#667085]">
          Counts by call / response status from sheets and manual updates
        </p>
      </footer>
    </div>
  )
}

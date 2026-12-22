import { BarChart3, Briefcase, Clock, FileText, PhoneCall, PieChart, UserPlus } from 'lucide-react'

import { cn } from '@/lib/utils'

import type { MyLeadOverviewEvent, MyLeadOverviewResult } from '../../../api/leadsApi.types'
import { LeadsOverviewCard } from '../LeadsOverviewCard'
import { OVERVIEW_FOCUS, OVERVIEW_MOTION } from '../leadsOverviewUi'
import { formatEventTime, formatHour, visibleHours } from './employeeOverviewUtils'

const OUTCOME_COLORS: Record<MyLeadOverviewResult['outcomesToday'][number]['key'], string> = {
  followUp: '#F59E0B',
  notInterested: '#EF4444',
  notHiring: '#64748B',
  futureHiring: '#6366F1',
  other: '#14B8A6',
}

export function CallsByHourCard({ rows }: { rows: MyLeadOverviewResult['callsByHour'] }) {
  const hours = visibleHours(rows)
  const byHour = new Map(rows.map((row) => [row.hour, row.calls]))
  const max = Math.max(1, ...rows.map((row) => row.calls))
  const total = rows.reduce((sum, row) => sum + row.calls, 0)
  const peak = rows.reduce((best, row) => (row.calls > best.calls ? row : best), rows[0] ?? { hour: 0, calls: 0 })

  return (
    <LeadsOverviewCard
      variant="overview"
      icon={BarChart3}
      title="Calls by hour"
      subtitle={total > 0 ? `Today · peak ${formatHour(peak.hour)} (${peak.calls})` : 'Today'}
    >
      {total === 0 ? (
        <p className="py-10 text-center text-sm text-[#667085]">No calls logged today yet.</p>
      ) : (
        <div className="flex h-48 items-end gap-1.5 sm:gap-2">
          {hours.map((hour) => {
            const calls = byHour.get(hour) ?? 0
            return (
              <div key={hour} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
                <span className="text-[11px] font-semibold tabular-nums text-[#17213A]">
                  {calls > 0 ? calls : ''}
                </span>
                <div className="flex h-32 w-full items-end">
                  <div
                    className="w-full rounded-t-md bg-[#14B8A6]"
                    style={{ height: `${(calls / max) * 100}%`, minHeight: calls > 0 ? 4 : 0 }}
                    title={`${formatHour(hour)}: ${calls} call${calls === 1 ? '' : 's'}`}
                  />
                </div>
                <span className="w-full truncate text-center text-[10px] text-[#667085]">
                  {formatHour(hour).replace(' ', '')}
                </span>
              </div>
            )
          })}
        </div>
      )}
    </LeadsOverviewCard>
  )
}

export function CallOutcomesCard({ rows }: { rows: MyLeadOverviewResult['outcomesToday'] }) {
  const total = rows.reduce((sum, row) => sum + row.count, 0)
  return (
    <LeadsOverviewCard variant="overview" icon={PieChart} title="Call outcomes" subtitle="Today">
      {total === 0 ? (
        <p className="py-10 text-center text-sm text-[#667085]">No call outcomes today yet.</p>
      ) : (
        <div className="space-y-5">
          <div className="flex h-4 w-full overflow-hidden rounded-full bg-[#EEF0F6]">
            {rows
              .filter((row) => row.count > 0)
              .map((row) => (
                <div
                  key={row.key}
                  style={{ width: `${(row.count / total) * 100}%`, backgroundColor: OUTCOME_COLORS[row.key] }}
                  title={`${row.label}: ${row.count}`}
                />
              ))}
          </div>
          <ul className="grid grid-cols-2 gap-3">
            {rows.map((row) => (
              <li key={row.key} className="flex items-center gap-2.5 rounded-xl bg-[#F7F8FC] px-3 py-2.5">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: OUTCOME_COLORS[row.key] }}
                  aria-hidden
                />
                <span className="min-w-0 flex-1 truncate text-[13px] text-[#667085]">{row.label}</span>
                <span className="text-sm font-bold tabular-nums text-[#17213A]">{row.count}</span>
                <span className="w-9 text-right text-[11px] tabular-nums text-[#667085]">
                  {Math.round((row.count / total) * 100)}%
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </LeadsOverviewCard>
  )
}

const EVENT_UI: Record<
  MyLeadOverviewEvent['type'],
  { icon: typeof PhoneCall; tile: string; verb: string }
> = {
  call: { icon: PhoneCall, tile: 'bg-[#CCFBF1] text-[#0F766E]', verb: 'Called' },
  lead: { icon: UserPlus, tile: 'bg-[#EFF6FF] text-[#1D4ED8]', verb: 'Created lead' },
  jd: { icon: FileText, tile: 'bg-[#FEF3C7] text-[#B45309]', verb: 'JD received from' },
}

export function TodayActivityCard({
  events,
  onViewAll,
  onOpenLead,
}: {
  events: MyLeadOverviewEvent[]
  onViewAll: () => void
  onOpenLead: (leadId: string) => void
}) {
  return (
    <LeadsOverviewCard
      variant="overview"
      icon={Clock}
      title="Today's activity"
      subtitle="Your latest calls, leads and JDs"
      className="h-full"
      bodyClassName="p-0"
      headerExtra={
        <button
          type="button"
          onClick={onViewAll}
          className={cn(
            'shrink-0 rounded-md px-2 py-1 text-[13px] font-semibold text-[#0F766E] hover:bg-[#F0FDFA]',
            OVERVIEW_MOTION,
            OVERVIEW_FOCUS,
          )}
        >
          View all
        </button>
      }
    >
      {events.length === 0 ? (
        <div className="flex flex-col items-center gap-2 px-5 py-10 text-center">
          <Briefcase className="h-6 w-6 text-[#98A2B3]" aria-hidden />
          <p className="text-sm text-[#667085]">Nothing logged today yet.</p>
        </div>
      ) : (
        <ul className="max-h-[420px] divide-y divide-[#E2E6EF] overflow-y-auto">
          {events.map((event) => {
            const ui = EVENT_UI[event.type]
            const Icon = ui.icon
            return (
              <li key={event.id}>
                <button
                  type="button"
                  onClick={() => onOpenLead(event.leadId)}
                  className={cn(
                    'flex w-full items-start gap-3 px-5 py-3 text-left hover:bg-[#F7F8FC]',
                    OVERVIEW_MOTION,
                    OVERVIEW_FOCUS,
                  )}
                >
                  <span
                    className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', ui.tile)}
                    aria-hidden
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] text-[#17213A]">
                      {ui.verb} <span className="font-semibold">{event.leadName}</span>
                    </span>
                    {event.detail ? (
                      <span className="block truncate text-xs text-[#667085]">{event.detail}</span>
                    ) : null}
                  </span>
                  <span className="shrink-0 text-xs tabular-nums text-[#667085]">
                    {formatEventTime(event.at)}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </LeadsOverviewCard>
  )
}

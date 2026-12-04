/**
 * Employee panel → My Leave tab: GET /employee-leave-policies/{employeeId}/dashboard (#22).
 */

import { useMemo } from 'react'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { getApiErrorMessage } from '@/services/api/errors'

import { useGetEmployeeLeavePolicyDashboardQuery } from '../../api/employeeLeavePoliciesApi'
import { mapDashboardSummaryCardsToStatItems } from '../../utils/mapDashboardSummaryToStatItems'
import { mapApiEmployeeLeavePolicyDashboard } from '../../utils/mapApiEmployeeLeavePolicyDashboard'
import { LeaveStatGrid } from '../LeaveStatGrid'
import { LeaveTypeChip } from '../LeaveTypeChip'
import { LeaveEmptyState } from '../shared/LeaveEmptyState'
import { LEAVE_TABLE_THEAD } from '../shared/leaveUi'
import { LEAVE_TABLE_BASE, leaveTdClass, leaveThClass } from '../shared/leaveTableLayout'

type EmployeeLeaveDashboardLiveSectionProps = {
  employeeId: string
  year: number
  enabled: boolean
}

function HistoryPill({ label, count }: { label: string; count: number }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-hrms-border/80 bg-hrms-muted-bg/60 px-3 py-1 text-xs text-hrms-text-secondary">
      <span className="font-medium text-hrms-navy">{label}</span>
      <span className="tabular-nums text-hrms-text-muted">·</span>
      <span className="tabular-nums font-semibold text-hrms-navy">{count}</span>
    </span>
  )
}

export function EmployeeLeaveDashboardLiveSection({
  employeeId,
  year,
  enabled,
}: EmployeeLeaveDashboardLiveSectionProps) {
  const { data, isError, error, isFetching } = useGetEmployeeLeavePolicyDashboardQuery(
    { employeeId, year },
    { skip: !enabled },
  )

  const view = useMemo(() => {
    if (!data || isError) return null
    return mapApiEmployeeLeavePolicyDashboard(data, year)
  }, [data, isError, year])

  const statItems = useMemo(
    () => (view ? mapDashboardSummaryCardsToStatItems(view.summaryCards) : []),
    [view],
  )

  const errorMessage =
    enabled && isError
      ? getApiErrorMessage(error, 'Unable to load your leave dashboard from the server.')
      : null

  if (!enabled) return null

  const hasContent =
    view &&
    (view.summaryCards.length > 0 ||
      view.typeRows.length > 0 ||
      view.accrualCount > 0 ||
      view.applicationsCount > 0 ||
      view.lopCount > 0)

  const showSummarySkeleton = isFetching && !view
  const showSummaryGrid = statItems.length > 0 && (view || !isFetching)

  return (
    <Card className="overflow-hidden border-hrms-border shadow-sm">
      <CardHeader className="border-b border-hrms-border bg-white pb-3">
        <CardTitle className="text-base font-semibold text-hrms-navy">Leave summary</CardTitle>
        <p className="mt-1 text-xs font-normal leading-relaxed text-hrms-text-muted">
          Calendar year {year} · Balances and usage from your assigned leave policies
        </p>
      </CardHeader>
      <CardContent className="space-y-5 p-5 text-sm">
        {errorMessage ? (
          <p
            className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
            role="alert"
          >
            {errorMessage}
          </p>
        ) : null}

        {showSummarySkeleton || showSummaryGrid ? (
          <LeaveStatGrid
            items={statItems}
            loading={showSummarySkeleton}
            itemLimit={12}
            skeletonCount={6}
          />
        ) : null}

        {!isFetching && !hasContent && !errorMessage ? (
          <LeaveEmptyState message={`No leave data for ${year} yet. Policies may not be assigned for this year.`} />
        ) : null}

        {view && view.typeRows.length > 0 ? (
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-hrms-navy">By leave type</h3>
            <div className="min-w-0 overflow-x-auto rounded-xl border border-hrms-border/80">
              <table className={cn(LEAVE_TABLE_BASE, 'min-w-[28rem] text-sm')}>
                <thead className={LEAVE_TABLE_THEAD}>
                  <tr>
                    <th className={leaveThClass('left', 'w-[40%]')}>Leave type</th>
                    <th className={leaveThClass('right', 'w-[20%]')}>Available</th>
                    <th className={leaveThClass('right', 'w-[20%]')}>Used</th>
                    <th className={leaveThClass('right', 'w-[20%]')}>Pending</th>
                  </tr>
                </thead>
                <tbody>
                  {view.typeRows.map((row) => (
                    <tr
                      key={row.id}
                      className="border-b border-hrms-border/40 last:border-b-0 transition-colors hover:bg-hrms-row-hover/60"
                    >
                      <td className={leaveTdClass('left')}>
                        <div className="flex flex-wrap items-center gap-2">
                          <LeaveTypeChip code={row.code} abbreviated />
                          <span className="font-medium text-hrms-navy">{row.name}</span>
                        </div>
                      </td>
                      <td className={leaveTdClass('right', 'font-normal text-hrms-navy')}>{row.available}</td>
                      <td className={leaveTdClass('right', 'font-normal text-hrms-text-secondary')}>{row.used}</td>
                      <td className={leaveTdClass('right', 'font-normal text-hrms-text-secondary')}>{row.pending}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}

        {view && (view.accrualCount > 0 || view.applicationsCount > 0 || view.lopCount > 0) ? (
          <div className="flex flex-col gap-2 border-t border-hrms-border/60 pt-4 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2">
            <span className="text-xs font-medium text-hrms-text-muted">Activity</span>
            <div className="flex flex-wrap gap-2">
              <HistoryPill label="Accruals" count={view.accrualCount} />
              <HistoryPill label="Applications" count={view.applicationsCount} />
              <HistoryPill label="LOP" count={view.lopCount} />
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}
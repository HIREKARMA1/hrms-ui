import { cn } from '@/lib/utils'
import { useLocation } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import {
  SmoothRefreshButton,
  SmoothRefreshFrame,
  useSmoothRefresh,
} from '@/components/ui/smooth-refresh'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { getApiErrorMessage } from '@/services/api/errors'

import {
  useGetDashboardActivitiesQuery,
  useGetDashboardOverviewQuery,
  useGetRecentApplicationsQuery,
  useGetRecruitmentAnalyticsQuery,
  useGetRecruitmentPipelineQuery,
  useGetUpcomingInterviewsQuery,
} from '../api/analyticsApi'
import {
  ApplicationStatusBadge,
  MonthlyApplicationsChart,
  PipelineFunnelChart,
  RecruitmentPageShell,
  SummaryStatCards,
} from '../components'
import { RECRUITMENT_CARD } from '../components/shared/recruitmentUi'
import { recruitmentOverviewStatsFromData } from '../utils/recruitmentOverviewStatLinks'

/** Overview-only layout tokens — keep spacing local so other recruitment pages are untouched. */
const OVERVIEW_STACK = 'flex flex-col gap-6 sm:gap-7'
const OVERVIEW_GRID = 'grid grid-cols-1 gap-6 lg:gap-7'
const OVERVIEW_CARD = cn(RECRUITMENT_CARD, 'flex h-full min-w-0 flex-col shadow-none')
const OVERVIEW_CARD_HEADER = 'gap-2 border-b border-[#E2E6EF] bg-[#FAFBFD] p-5 pb-4'
const OVERVIEW_CARD_CONTENT = 'flex flex-1 flex-col p-5 pt-4'

export function RecruitmentOverviewPage() {
  const { pathname } = useLocation()
  const overview = useGetDashboardOverviewQuery()
  const pipeline = useGetRecruitmentPipelineQuery()
  const recent = useGetRecentApplicationsQuery()
  const upcoming = useGetUpcomingInterviewsQuery()
  const activities = useGetDashboardActivitiesQuery()
  const recruitmentAnalytics = useGetRecruitmentAnalyticsQuery()

  const loading =
    overview.isLoading || pipeline.isLoading || recent.isLoading || upcoming.isLoading

  const stats = overview.data
    ? recruitmentOverviewStatsFromData(pathname, overview.data)
    : []

  const refetchAll = () => {
    void overview.refetch()
    void pipeline.refetch()
    void recent.refetch()
    void upcoming.refetch()
    void activities.refetch()
    void recruitmentAnalytics.refetch()
  }

  const refresh = useSmoothRefresh({
    isFetching:
      (overview.isFetching && Boolean(overview.data)) ||
      (pipeline.isFetching && Boolean(pipeline.data)) ||
      (recent.isFetching && Boolean(recent.data)) ||
      (upcoming.isFetching && Boolean(upcoming.data)),
  })

  const hasError =
    overview.isError ||
    pipeline.isError ||
    recent.isError ||
    upcoming.isError ||
    recruitmentAnalytics.isError

  return (
    <RecruitmentPageShell
      activeSection="Overview"
      trailing={
        <SmoothRefreshButton
          isRefreshing={refresh.isRefreshing}
          disabled={loading}
          onRefresh={() =>
            void refresh.run(async () => {
              await Promise.all([
                overview.refetch(),
                pipeline.refetch(),
                recent.refetch(),
                upcoming.refetch(),
                activities.refetch(),
              ])
            })
          }
        />
      }
    >
      <SmoothRefreshFrame refreshing={refresh.isRefreshing}>
        <div className={OVERVIEW_STACK}>
          {loading ? <Skeleton className="h-24 w-full" /> : null}
          {hasError ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {getApiErrorMessage(
                overview.error ??
                  pipeline.error ??
                  recent.error ??
                  upcoming.error ??
                  recruitmentAnalytics.error,
                'Could not load dashboard data.',
              )}
              <Button type="button" variant="outline" size="sm" className="mt-2" onClick={refetchAll}>
                Retry
              </Button>
            </div>
          ) : null}

          {stats.length > 0 ? <SummaryStatCards stats={stats} /> : null}

          <div className={cn(OVERVIEW_GRID, 'lg:grid-cols-2')}>
            {pipeline.data ? (
              <div className="min-w-0">
                <PipelineFunnelChart pipeline={pipeline.data} />
              </div>
            ) : (
              <Skeleton className="h-72 w-full" />
            )}
            <div className="min-w-0">
              <MonthlyApplicationsChart analytics={recruitmentAnalytics.data ?? null} />
            </div>
          </div>

          <div className={cn(OVERVIEW_GRID, 'lg:grid-cols-2')}>
            <Card className={OVERVIEW_CARD}>
              <CardHeader className={OVERVIEW_CARD_HEADER}>
                <CardTitle className="text-[#17213A]">Recent Applications</CardTitle>
                <CardDescription className="text-[#667085]">From dashboard API</CardDescription>
              </CardHeader>
              <CardContent className={OVERVIEW_CARD_CONTENT}>
                {recent.isLoading ? (
                  <Skeleton className="h-32 w-full" />
                ) : recent.isError ? (
                  <p className="text-sm text-red-600">
                    {getApiErrorMessage(recent.error, 'Could not load recent applications.')}
                  </p>
                ) : (recent.data ?? []).length === 0 ? (
                  <p className="text-sm text-[#667085]">No recent applications.</p>
                ) : (
                  <div className="min-w-0 overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Candidate</TableHead>
                          <TableHead>Job</TableHead>
                          <TableHead>Stage</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {(recent.data ?? []).map((row) => (
                          <TableRow key={row.id || `${row.candidateName}-${row.appliedAt}`}>
                            <TableCell>
                              <p className="font-medium text-[#17213A]">
                                {row.candidateName?.trim() || 'Unknown candidate'}
                              </p>
                              {row.appliedAt ? (
                                <p className="mt-1 text-xs text-[#667085]">
                                  {new Date(row.appliedAt).toLocaleString()}
                                </p>
                              ) : null}
                            </TableCell>
                            <TableCell className="text-[#667085]">
                              {row.jobTitle?.trim() || '—'}
                            </TableCell>
                            <TableCell>
                              {row.status ? (
                                <ApplicationStatusBadge status={row.status} />
                              ) : (
                                '—'
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className={OVERVIEW_CARD}>
              <CardHeader className={OVERVIEW_CARD_HEADER}>
                <CardTitle className="text-[#17213A]">Upcoming Interviews</CardTitle>
                <CardDescription className="text-[#667085]">Scheduled from dashboard API</CardDescription>
              </CardHeader>
              <CardContent className={OVERVIEW_CARD_CONTENT}>
                {upcoming.isLoading ? (
                  <Skeleton className="h-32 w-full" />
                ) : (upcoming.data ?? []).length === 0 ? (
                  <p className="text-sm text-[#667085]">None scheduled.</p>
                ) : (
                  <div className="min-w-0 overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Candidate</TableHead>
                          <TableHead>When</TableHead>
                          <TableHead>Round</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {(upcoming.data ?? []).map((row) => (
                          <TableRow key={row.id}>
                            <TableCell className="font-medium text-[#17213A]">
                              {row.candidateName}
                            </TableCell>
                            <TableCell className="text-[#667085]">{row.scheduledAt}</TableCell>
                            <TableCell className="text-[#667085]">{row.round}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <Card className={OVERVIEW_CARD}>
            <CardHeader className={OVERVIEW_CARD_HEADER}>
              <CardTitle className="text-[#17213A]">Recent Activities</CardTitle>
              <CardDescription className="text-[#667085]">Latest recruitment events</CardDescription>
            </CardHeader>
            <CardContent className={OVERVIEW_CARD_CONTENT}>
              {activities.isLoading ? (
                <Skeleton className="h-32 w-full" />
              ) : (activities.data ?? []).length === 0 ? (
                <p className="text-sm text-[#667085]">No activities logged.</p>
              ) : (
                <ul className="space-y-4">
                  {(activities.data ?? []).map((item) => (
                    <li
                      key={item.id}
                      className="rounded-xl border border-[#E2E6EF] bg-[#F7F8FC] px-4 py-3"
                    >
                      <p className="text-sm font-medium text-[#17213A]">{item.text}</p>
                      <p className="mt-1.5 text-xs text-[#667085]">{item.occurredAt}</p>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </SmoothRefreshFrame>
    </RecruitmentPageShell>
  )
}

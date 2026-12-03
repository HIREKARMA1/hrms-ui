import {
  CheckCircle2,
  Clock3,
  FileCheck2,
  Handshake,
  Percent,
  UserCheck,
  UserMinus,
  Users,
} from 'lucide-react'

import { cn } from '@/lib/utils'
import { useLocation } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { recruitmentWorkspacePrefix } from '../utils/recruitmentRoutes'
import {
  SmoothRefreshButton,
  SmoothRefreshFrame,
  useSmoothRefresh,
} from '@/components/ui/smooth-refresh'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { getApiErrorMessage } from '@/services/api/errors'

import {
  useGetRecruitmentAnalyticsQuery,
  useGetRecruitmentPipelineQuery,
} from '../api/analyticsApi'
import {
  CandidateSourceChart,
  HiringTrendsChart,
  PipelineFunnelChart,
  RecruitmentPageShell,
  SummaryStatCards,
} from '../components'
import { RECRUITMENT_CARD } from '../components/shared/recruitmentUi'

export function RecruitmentAnalyticsPage() {
  const { pathname } = useLocation()
  const recruitmentPath = `/${recruitmentWorkspacePrefix(pathname)}/recruitment`
  const analytics = useGetRecruitmentAnalyticsQuery()
  const pipeline = useGetRecruitmentPipelineQuery()

  const refetch = () => {
    void analytics.refetch()
    void pipeline.refetch()
  }

  const refresh = useSmoothRefresh({
    isFetching:
      (analytics.isFetching && Boolean(analytics.data)) ||
      (pipeline.isFetching && Boolean(pipeline.data)),
  })

  const metrics = analytics.data
  const stats = metrics
    ? [
        {
          label: 'Shortlisted',
          value: metrics.shortlisted,
          icon: UserCheck,
          to: `${recruitmentPath}/pipeline?status=SHORTLISTED`,
        },
        {
          label: 'Joined',
          value: metrics.joined,
          icon: CheckCircle2,
          to: `${recruitmentPath}/pipeline?status=JOINED`,
        },
        {
          label: 'Rejected',
          value: metrics.raw.rejected as number ?? 0,
          icon: UserMinus,
          to: `${recruitmentPath}/pipeline`,
        },
        { label: 'Offers released', value: metrics.offersReleased, icon: Handshake, to: `${recruitmentPath}/offers` },
        { label: 'Interviews', value: metrics.interviewsScheduled, icon: Clock3, to: `${recruitmentPath}/interviews` },
        { label: 'Applications', value: metrics.totalApplications, icon: FileCheck2, to: `${recruitmentPath}/pipeline` },
        { label: 'Candidates', value: metrics.totalCandidates, icon: Users, to: `${recruitmentPath}/candidates` },
        {
          label: 'Conversion %',
          value: metrics.conversionRate ?? 0,
          icon: Percent,
          to: `${recruitmentPath}/pipeline?status=JOINED`,
        },
      ]
    : []

  return (
    <RecruitmentPageShell
      activeSection="Analytics"
      trailing={
        <SmoothRefreshButton
          isRefreshing={refresh.isRefreshing}
          disabled={analytics.isLoading || pipeline.isLoading}
          onRefresh={() =>
            void refresh.run(async () => {
              await Promise.all([analytics.refetch(), pipeline.refetch()])
            })
          }
        />
      }
    >
      <SmoothRefreshFrame refreshing={refresh.isRefreshing}>
      {analytics.isError || pipeline.isError ? (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {getApiErrorMessage(analytics.error ?? pipeline.error, 'Could not load analytics.')}
          <Button type="button" variant="outline" size="sm" className="mt-2" onClick={refetch}>
            Retry
          </Button>
        </div>
      ) : null}

      {analytics.isLoading ? <Skeleton className="mb-4 h-24 w-full" /> : null}
      {stats.length > 0 ? <SummaryStatCards stats={stats} /> : null}

      <div className="grid gap-4 xl:grid-cols-2">
        {pipeline.isLoading ? (
          <Skeleton className="h-72" />
        ) : pipeline.data ? (
          <PipelineFunnelChart pipeline={pipeline.data} />
        ) : null}
        <HiringTrendsChart analytics={metrics ?? null} />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <CandidateSourceChart analytics={metrics ?? null} />
        <Card className={cn(RECRUITMENT_CARD, 'shadow-none')}>
          <CardHeader>
            <CardTitle>Time to hire</CardTitle>
            <CardDescription>From analytics API when provided</CardDescription>
          </CardHeader>
          <CardContent className="text-3xl font-semibold text-navy">
            {metrics?.avgTimeToHireDays != null ? `${metrics.avgTimeToHireDays} days` : '—'}
          </CardContent>
        </Card>
      </div>
      </SmoothRefreshFrame>
    </RecruitmentPageShell>
  )
}
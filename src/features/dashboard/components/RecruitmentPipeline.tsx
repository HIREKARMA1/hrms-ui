/**
 * Manager dashboard recruitment funnel — live GET /recruitment/pipeline
 * (falls back to dashboard overview counts when pipeline is unavailable).
 */

import { useMemo } from 'react'

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  useGetDashboardOverviewQuery,
  useGetRecruitmentPipelineQuery,
} from '@/features/recruitment/api/analyticsApi'
import { useOptionalFeatureAccess } from '@/features/rbac/hooks/useFeatureAccess'
import { getApiErrorMessage } from '@/services/api/errors'

type StageRow = { id: string; label: string; count: number }

function overviewFallbackStages(overview: {
  openJobs: number
  totalApplications: number
  shortlisted: number
  interviewsScheduled: number
  offersReleased: number
  joined: number
}): StageRow[] {
  return [
    { id: 'openJobs', label: 'Open jobs', count: overview.openJobs },
    { id: 'applications', label: 'Applications', count: overview.totalApplications },
    { id: 'shortlisted', label: 'Shortlisted', count: overview.shortlisted },
    { id: 'interviews', label: 'Interviews', count: overview.interviewsScheduled },
    { id: 'offers', label: 'Offers', count: overview.offersReleased },
    { id: 'joined', label: 'Joined', count: overview.joined },
  ]
}

export function RecruitmentPipeline() {
  const { canAccess } = useOptionalFeatureAccess()
  const canRecruitment =
    canAccess('recruitment.jobs') ||
    canAccess('recruitment.pipeline') ||
    canAccess('recruitment.overview') ||
    canAccess('recruitment.analytics')

  const pipeline = useGetRecruitmentPipelineQuery(undefined, { skip: !canRecruitment })
  const overview = useGetDashboardOverviewQuery(undefined, {
    skip: !canRecruitment || (!pipeline.isError && Boolean(pipeline.data)),
  })

  const stages = useMemo((): StageRow[] => {
    if (pipeline.data?.stages?.length) {
      return pipeline.data.stages.map((stage) => ({
        id: stage.status,
        label: stage.label?.trim() || stage.status,
        count: stage.count,
      }))
    }
    if (overview.data) return overviewFallbackStages(overview.data)
    return []
  }, [overview.data, pipeline.data])

  const maxCount = Math.max(1, ...stages.map((stage) => stage.count))
  const loading =
    canRecruitment &&
    ((pipeline.isLoading && !pipeline.data) ||
      (pipeline.isError && overview.isLoading && !overview.data))
  const error =
    canRecruitment && pipeline.isError && overview.isError
      ? getApiErrorMessage(
          overview.error ?? pipeline.error,
          'Could not load recruitment pipeline.',
        )
      : null

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Recruitment Pipeline</CardTitle>
        <CardDescription>Candidate progress across hiring stages</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!canRecruitment ? (
          <p className="text-sm text-slate-500">
            Recruitment access is not available for this role.
          </p>
        ) : loading ? (
          <Skeleton className="h-40 w-full rounded-xl" />
        ) : error ? (
          <p className="text-sm text-rose-700">{error}</p>
        ) : stages.length === 0 ? (
          <p className="text-sm text-slate-500">No recruitment pipeline data yet.</p>
        ) : (
          stages.map((stage) => (
            <div key={stage.id}>
              <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
                <span className="font-medium text-slate-700">{stage.label}</span>
                <span className="font-semibold text-slate-900">{stage.count}</span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-[#0F766E]"
                  style={{ width: `${(stage.count / maxCount) * 100}%` }}
                />
              </div>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  )
}

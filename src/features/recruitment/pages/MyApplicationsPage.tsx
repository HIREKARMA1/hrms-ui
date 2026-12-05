/**
 * Application history for the signed-in Manager/Employee.
 * Uses GET /recruitment/applications/me after resolving candidate via
 * GET /recruitment/candidates/me (jobs:read — no ATS candidates:read required).
 * No status-management controls (PATCH status is for authorized ATS roles).
 */
import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'

import { useAuthenticatedUser } from '@/features/auth/hooks/useAuthenticatedUser'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  SmoothRefreshButton,
  SmoothRefreshFrame,
  useSmoothRefresh,
} from '@/components/ui/smooth-refresh'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { TablePagination } from '@/components/ui/table-pagination'
import { getApiErrorMessage } from '@/services/api/errors'

import {
  APPLICATIONS_PAGE_SIZE,
  useListMyApplicationsQuery,
} from '../api/applicationsApi'
import { useGetMyCandidateQuery } from '../api/candidatesApi'
import { RecruitmentPageShell } from '../components'
import { MyApplicationCard } from '../components/mobile/MyApplicationCard'
import { RecruitmentJobsSectionToggle } from '../components/mobile/RecruitmentJobsSectionToggle'
import { RECRUITMENT_CARD } from '../components/shared/recruitmentUi'
import { formatApplicationStatus } from '../utils/applicationFormat'
import { formatPostedDate } from '../utils/jobFormat'
import { resolveCandidateFromMe } from '../utils/internalApply'
import { internalJobsPath, recruitmentWorkspacePrefix } from '../utils/recruitmentRoutes'

export function MyApplicationsPage() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const prefix = recruitmentWorkspacePrefix(pathname)
  const { user } = useAuthenticatedUser()
  const [page, setPage] = useState(1)
  const jobsPath = internalJobsPath(prefix)

  const email = user?.email?.trim() ?? ''
  const myCandidate = useGetMyCandidateQuery(undefined, { skip: !email })
  const candidateLookupStatus = (myCandidate.error as { status?: unknown } | undefined)?.status
  const candidateResolution = useMemo(
    () =>
      resolveCandidateFromMe({
        email,
        candidate: myCandidate.data,
        fetchError: myCandidate.isError ? myCandidate.error : undefined,
        is404: myCandidate.isError && candidateLookupStatus === 404,
        is403: myCandidate.isError && candidateLookupStatus === 403,
        isLoading:
          Boolean(email) &&
          (myCandidate.isLoading || myCandidate.isFetching) &&
          !myCandidate.data &&
          !myCandidate.isError,
      }),
    [
      email,
      myCandidate.data,
      myCandidate.isError,
      myCandidate.error,
      myCandidate.isLoading,
      myCandidate.isFetching,
      candidateLookupStatus,
    ],
  )
  const candidateId =
    candidateResolution.status === 'resolved' ? candidateResolution.candidateId : null

  const list = useListMyApplicationsQuery(
    {
      page,
      limit: APPLICATIONS_PAGE_SIZE,
      sortBy: 'appliedAt',
      sortOrder: 'desc',
    },
    { skip: !email || candidateResolution.status === 'error' },
  )

  const items = list.data?.items ?? []
  const pagination = list.data?.pagination
  const totalPages = pagination?.totalPages ?? 0
  const candidateLookupFailed = candidateResolution.status === 'error'
  const refresh = useSmoothRefresh({
    isFetching:
      (list.isFetching && Boolean(list.data)) ||
      (myCandidate.isFetching && Boolean(myCandidate.data)),
  })

  return (
    <RecruitmentPageShell
      activeSection="My Applications"
      trailing={
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" className="hidden lg:inline-flex" asChild>
            <Link to={jobsPath}>Browse jobs</Link>
          </Button>
          <SmoothRefreshButton
            isRefreshing={refresh.isRefreshing}
            disabled={list.isLoading}
            onRefresh={() =>
              void refresh.run(async () => {
                await Promise.all([myCandidate.refetch(), list.refetch()])
              })
            }
          />
        </div>
      }
    >
      <div className="lg:hidden">
        <RecruitmentJobsSectionToggle
          value="applications"
          onChange={(id) => {
            if (id === 'open') navigate(jobsPath)
          }}
          tabs={[
            { id: 'open', label: 'Open jobs' },
            { id: 'applications', label: 'My applications' },
          ]}
        />
      </div>

      {candidateLookupFailed ||
      candidateResolution.status === 'missing' ||
      candidateResolution.status === 'inactive' ? (
        <div className={`${RECRUITMENT_CARD} space-y-3 p-6`}>
          <p role="status" className="text-sm text-amber-900">
            {'message' in candidateResolution ? candidateResolution.message : null}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => void myCandidate.refetch()}
              disabled={myCandidate.isFetching}
            >
              Retry profile lookup
            </Button>
            <Button type="button" variant="outline" asChild>
              <Link to="/contact-administrator">Contact HR / Administrator</Link>
            </Button>
            <Button type="button" variant="outline" asChild>
              <Link to={internalJobsPath(prefix)}>Back to job board</Link>
            </Button>
          </div>
        </div>
      ) : candidateResolution.status === 'pending' || myCandidate.isLoading || list.isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-28 w-full rounded-[1.25rem] lg:hidden" />
          <Skeleton className="h-28 w-full rounded-[1.25rem] lg:hidden" />
          <div className="hidden space-y-3 p-4 lg:block">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        </div>
      ) : list.isError ? (
        <div className="space-y-3 rounded-2xl border border-red-200 bg-white p-6">
          <p role="alert" className="text-sm text-red-600">
            {getApiErrorMessage(list.error, 'Could not load your applications.')}
          </p>
          <Button type="button" variant="outline" onClick={() => void list.refetch()}>
            Retry
          </Button>
        </div>
      ) : items.length === 0 ? (
        <div className={`${RECRUITMENT_CARD} space-y-4 p-8 text-center`}>
          <p className="text-sm text-slate-500">
            You have not submitted any applications yet.
          </p>
          <Button type="button" variant="outline" asChild>
            <Link to={internalJobsPath(prefix)}>Browse open jobs</Link>
          </Button>
        </div>
      ) : (
        <>
          <SmoothRefreshFrame refreshing={refresh.isRefreshing} className="space-y-3 lg:hidden">
            {items.map((app) => (
              <MyApplicationCard key={app.id} application={app} />
            ))}
          </SmoothRefreshFrame>

          <SmoothRefreshFrame
            refreshing={refresh.isRefreshing}
            className="hidden overflow-hidden rounded-2xl border border-border-soft bg-white shadow-sm lg:block"
          >
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Job</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="hidden sm:table-cell">Source</TableHead>
                  <TableHead>Applied</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((app) => (
                  <TableRow key={app.id}>
                    <TableCell>
                      <p className="font-medium text-navy">
                        {app.jobPosting?.title ?? app.jobPostingId}
                      </p>
                      <p className="break-all text-xs text-text-secondary">{app.id}</p>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{formatApplicationStatus(app.status)}</Badge>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">{app.source}</TableCell>
                    <TableCell>{formatPostedDate(app.appliedAt ?? app.createdAt)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </SmoothRefreshFrame>
        </>
      )}

      {candidateId && pagination && totalPages > 0 ? (
        <TablePagination
          className="mt-4"
          page={page}
          totalPages={totalPages}
          total={pagination.total}
          itemLabel="applications"
          disabled={list.isFetching}
          onPageChange={setPage}
        />
      ) : null}
    </RecruitmentPageShell>
  )
}

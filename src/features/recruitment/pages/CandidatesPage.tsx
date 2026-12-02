import { Download } from 'lucide-react'
import { useState } from 'react'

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
import { getApiErrorMessage } from '@/services/api/errors'

import { useDownloadReferralResumeMutation, useListReferralsQuery } from '../api/referralsApi'
import { RecruitmentPageShell } from '../components'

export function CandidatesPage() {
  const referrals = useListReferralsQuery({ page: 1, limit: 100 })
  const [downloadReferralResume, resumeDownload] = useDownloadReferralResumeMutation()
  const [downloadError, setDownloadError] = useState<string | null>(null)
  const referralItems = referrals.data?.items ?? []
  const refresh = useSmoothRefresh({
    isFetching: referrals.isFetching && Boolean(referrals.data),
  })

  const downloadResume = async (id: string, filename: string) => {
    setDownloadError(null)
    try {
      const blob = await downloadReferralResume(id).unwrap()
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = filename
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (error) {
      setDownloadError(getApiErrorMessage(error, 'Could not download the referral resume.'))
    }
  }

  return (
    <RecruitmentPageShell
      activeSection="Candidates"
      trailing={
        <SmoothRefreshButton
          label="Refresh referrals"
          isRefreshing={refresh.isRefreshing}
          disabled={referrals.isLoading}
          onRefresh={() => void refresh.run(() => referrals.refetch())}
        />
      }
    >
      <SmoothRefreshFrame
        refreshing={refresh.isRefreshing}
        className="space-y-4 rounded-2xl border border-border-soft bg-white p-4 shadow-sm sm:p-5"
      >
        <div>
          <h2 className="text-lg font-semibold text-navy">Employee Referrals</h2>
          <p className="text-sm text-text-secondary">
            Candidates referred by employees for published jobs.
          </p>
        </div>

        {downloadError ? <p role="alert" className="text-sm text-red-600">{downloadError}</p> : null}
        {referrals.isLoading ? (
          <div className="space-y-3"><Skeleton className="h-12 w-full" /><Skeleton className="h-12 w-full" /></div>
        ) : referrals.isError ? (
          <div className="space-y-2">
            <p role="alert" className="text-sm text-red-600">
              {getApiErrorMessage(referrals.error, 'Could not load employee referrals.')}
            </p>
            <Button type="button" variant="outline" size="sm" onClick={() => void referrals.refetch()}>
              Retry
            </Button>
          </div>
        ) : referralItems.length === 0 ? (
          <p className="rounded-xl bg-muted-bg/50 px-4 py-8 text-center text-sm text-text-secondary">
            No employee referrals have been submitted yet.
          </p>
        ) : (
          <>
            <div className="space-y-3 md:hidden">
              {referralItems.map((referral) => (
                <article key={referral.id} className="space-y-3 rounded-xl border border-border-soft p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="break-words font-semibold text-navy">{referral.candidateName}</h3>
                      <p className="break-all text-sm text-text-secondary">{referral.candidateEmail}</p>
                      <p className="text-sm text-text-secondary">{referral.candidatePhone}</p>
                    </div>
                    <Badge variant="secondary" className="shrink-0">{referral.status.replaceAll('_', ' ')}</Badge>
                  </div>
                  <dl className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
                    <div><dt className="text-xs text-text-secondary">Job</dt><dd>{referral.jobPosting.title}</dd></div>
                    <div><dt className="text-xs text-text-secondary">Referred by</dt><dd>{referral.employee.firstName} {referral.employee.lastName}</dd></div>
                    <div><dt className="text-xs text-text-secondary">Relationship</dt><dd>{referral.relationship}</dd></div>
                    <div><dt className="text-xs text-text-secondary">Submitted</dt><dd>{new Date(referral.createdAt).toLocaleDateString()}</dd></div>
                    <div className="sm:col-span-2">
                      <dt className="text-xs text-text-secondary">Experience / current role</dt>
                      <dd>{[referral.location, referral.experienceYears ? `${referral.experienceYears} yrs` : null, referral.currentCompany, referral.currentDesignation].filter(Boolean).join(' · ') || '—'}</dd>
                    </div>
                  </dl>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-soft pt-3">
                    <span className="min-w-0 break-all text-xs text-text-secondary">{referral.resume.originalName}</span>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={resumeDownload.isLoading}
                      onClick={() => void downloadResume(referral.id, referral.resume.originalName)}
                    >
                      <Download className="h-4 w-4" />
                      Download resume
                    </Button>
                  </div>
                </article>
              ))}
            </div>

            <div className="hidden overflow-x-auto rounded-xl border border-border-soft md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Candidate</TableHead>
                    <TableHead>Job</TableHead>
                    <TableHead>Referred by</TableHead>
                    <TableHead>Relationship / Reference</TableHead>
                    <TableHead>Resume</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Submitted</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {referralItems.map((referral) => (
                    <TableRow key={referral.id}>
                      <TableCell className="min-w-52">
                        <p className="font-medium text-navy">{referral.candidateName}</p>
                        <p className="break-all text-xs text-text-secondary">{referral.candidateEmail}</p>
                        <p className="text-xs text-text-secondary">{referral.candidatePhone}</p>
                        <p className="text-xs text-text-secondary">
                          {[referral.location, referral.experienceYears ? `${referral.experienceYears} yrs` : null, referral.currentCompany, referral.currentDesignation].filter(Boolean).join(' · ') || '—'}
                        </p>
                      </TableCell>
                      <TableCell className="min-w-36">{referral.jobPosting.title}</TableCell>
                      <TableCell className="min-w-40">
                        <p>{referral.employee.firstName} {referral.employee.lastName}</p>
                        <p className="text-xs text-text-secondary">{referral.employee.employeeCode}</p>
                      </TableCell>
                      <TableCell className="min-w-44">
                        <p>{referral.relationship}</p>
                        {referral.referenceEmail ? <p className="break-all text-xs text-text-secondary">{referral.referenceEmail}</p> : null}
                      </TableCell>
                      <TableCell className="min-w-48">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={resumeDownload.isLoading}
                          onClick={() => void downloadResume(referral.id, referral.resume.originalName)}
                        >
                          <Download className="h-4 w-4" />
                          {resumeDownload.isLoading && resumeDownload.originalArgs === referral.id ? 'Downloading…' : referral.resume.originalName}
                        </Button>
                      </TableCell>
                      <TableCell><Badge variant="secondary">{referral.status.replaceAll('_', ' ')}</Badge></TableCell>
                      <TableCell className="whitespace-nowrap">{new Date(referral.createdAt).toLocaleDateString()}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </SmoothRefreshFrame>
    </RecruitmentPageShell>
  )
}

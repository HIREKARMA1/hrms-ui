import { Plus } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'

import { Feature } from '@/features/rbac/components/Feature'
import { Button } from '@/components/ui/button'
import {
  SmoothRefreshButton,
  SmoothRefreshFrame,
  useSmoothRefresh,
} from '@/components/ui/smooth-refresh'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import { getApiErrorMessage } from '@/services/api/errors'

import {
  INTERVIEWS_PAGE_SIZE,
  useListInterviewsQuery,
  useSubmitInterviewFeedbackMutation,
} from '../api/interviewsApi'
import type { InterviewRecommendation } from '../api/interviewsApi.types'
import { RecruitmentPageShell } from '../components'
import { RECRUITMENT_INFO_NOTE } from '../components/shared/recruitmentUi'
import { getInterviewErrorMessage } from '../api/interviewsApi'

const RECOMMENDATIONS: { value: InterviewRecommendation; label: string }[] = [
  { value: 'PASS', label: 'Selected' },
  { value: 'FAIL', label: 'Rejected' },
  { value: 'HOLD', label: 'Hold' },
]

function formatInterviewDateTime(value: string | null): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  }).format(date)
}

type FeedbackForm = {
  interviewId: string
  recommendation: InterviewRecommendation
  overallRating: string
  strengths: string
  weaknesses: string
  comments: string
}

const emptyForm: FeedbackForm = {
  interviewId: '',
  recommendation: 'HOLD',
  overallRating: '',
  strengths: '',
  weaknesses: '',
  comments: '',
}

export function InterviewFeedbackPage() {
  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState<FeedbackForm>(emptyForm)
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  /** Synchronous guard: `saving` state lags a fast double click. */
  const submittingRef = useRef(false)

  const interviewsQuery = useListInterviewsQuery({ page: 1, limit: INTERVIEWS_PAGE_SIZE })
  const [submitFeedback] = useSubmitInterviewFeedbackMutation()

  const rows = useMemo(() => interviewsQuery.data?.items ?? [], [interviewsQuery.data])
  const refresh = useSmoothRefresh({
    isFetching: interviewsQuery.isFetching && Boolean(interviewsQuery.data),
  })

  const openCreate = () => {
    setForm({
      ...emptyForm,
      interviewId: rows[0]?.id ?? '',
    })
    setFormError(null)
    setNotice(null)
    setFormOpen(true)
  }

  const saveFeedback = async () => {
    if (!form.interviewId) {
      setFormError('Select an interview.')
      return
    }
    const overallRating = Number(form.overallRating)
    if (!Number.isInteger(overallRating) || overallRating < 1 || overallRating > 5) {
      setFormError('Enter an overall rating from 1 to 5.')
      return
    }
    if (!form.strengths.trim() || !form.weaknesses.trim()) {
      setFormError('Enter both strengths and areas for improvement.')
      return
    }
    if (submittingRef.current) return
    submittingRef.current = true
    setSaving(true)
    setFormError(null)
    try {
      const submitted = await submitFeedback({
        id: form.interviewId,
        body: {
          recommendation: form.recommendation,
          overallRating,
          strengths: form.strengths.trim(),
          weaknesses: form.weaknesses.trim(),
          ...(form.comments.trim() ? { comments: form.comments.trim() } : {}),
        },
      }).unwrap()
      setNotice(submitted.responseMessage ?? 'Feedback submitted.')
      setFormOpen(false)
      void interviewsQuery.refetch()
    } catch (error) {
      setFormError(getInterviewErrorMessage(error, 'Could not submit feedback.'))
    } finally {
      submittingRef.current = false
      setSaving(false)
    }
  }

  return (
    <RecruitmentPageShell
      activeSection="Interview Feedback"
      trailing={
        <div className="flex gap-2">
          <SmoothRefreshButton
            isRefreshing={refresh.isRefreshing}
            disabled={interviewsQuery.isLoading}
            onRefresh={() => void refresh.run(() => interviewsQuery.refetch())}
          />
          <Feature name="recruitment.manage">
            <Button type="button" className="gap-2" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Submit Feedback
            </Button>
          </Feature>
        </div>
      }
    >
      {notice ? (
        <div role="status" className={RECRUITMENT_INFO_NOTE}>
          {notice}
        </div>
      ) : null}
      <SmoothRefreshFrame
        refreshing={refresh.isRefreshing}
        className="overflow-hidden rounded-2xl border border-border-soft bg-white shadow-sm"
      >
        {interviewsQuery.isLoading ? (
          <Skeleton className="m-4 h-32 w-full" />
        ) : interviewsQuery.isError ? (
          <div className="space-y-3 p-6">
            <p role="alert" className="text-sm text-red-600">
              {getApiErrorMessage(interviewsQuery.error, 'Could not load interviews.')}
            </p>
            <Button type="button" variant="outline" onClick={() => void interviewsQuery.refetch()}>
              Retry
            </Button>
          </div>
        ) : rows.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">No interviews to show.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Candidate</TableHead>
                <TableHead>Job</TableHead>
                <TableHead>Round</TableHead>
                <TableHead>Scheduled</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="font-medium text-navy">
                    {row.candidateName ?? row.candidateId}
                  </TableCell>
                  <TableCell>{row.jobTitle ?? '—'}</TableCell>
                  <TableCell>{row.round ?? '—'}</TableCell>
                  <TableCell className="whitespace-nowrap">{formatInterviewDateTime(row.scheduledAt)}</TableCell>
                  <TableCell>{row.status ?? '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </SmoothRefreshFrame>

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-h-[90dvh] w-[calc(100vw-1.5rem)] max-w-md overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Interview feedback</DialogTitle>
          </DialogHeader>
          {formError ? (
            <p role="alert" className="text-sm text-red-600">
              {formError}
            </p>
          ) : null}
          <div className="grid gap-3">
            <div className="space-y-2">
              <Label>Interview</Label>
              <Select
                value={form.interviewId}
                onValueChange={(v) => setForm((f) => ({ ...f, interviewId: v }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select interview" />
                </SelectTrigger>
                <SelectContent>
                  {rows.map((row) => (
                    <SelectItem key={row.id} value={row.id}>
                      {row.candidateName ?? row.id} · {row.round ?? 'Round'}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Recommendation</Label>
              <Select
                value={form.recommendation}
                onValueChange={(v) =>
                  setForm((f) => ({ ...f, recommendation: v as InterviewRecommendation }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {RECOMMENDATIONS.map((recommendation) => (
                    <SelectItem key={recommendation.value} value={recommendation.value}>
                      {recommendation.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="feedback-overall-rating">Overall rating (1–5) *</Label>
              <Input
                id="feedback-overall-rating"
                type="number"
                min={1}
                max={5}
                step={1}
                inputMode="numeric"
                value={form.overallRating}
                onChange={(event) => setForm((current) => ({ ...current, overallRating: event.target.value }))}
                placeholder="Rate from 1 to 5"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="feedback-strengths">Strengths *</Label>
              <Textarea
                id="feedback-strengths"
                maxLength={5000}
                value={form.strengths}
                onChange={(event) => setForm((current) => ({ ...current, strengths: event.target.value }))}
                placeholder="What did the candidate do well?"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="feedback-weaknesses">Areas for improvement *</Label>
              <Textarea
                id="feedback-weaknesses"
                maxLength={5000}
                value={form.weaknesses}
                onChange={(event) => setForm((current) => ({ ...current, weaknesses: event.target.value }))}
                placeholder="What could the candidate improve?"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="feedback-comments">Additional comments</Label>
              <Textarea
                id="feedback-comments"
                maxLength={5000}
                value={form.comments}
                onChange={(event) => setForm((current) => ({ ...current, comments: event.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Feature name="recruitment.manage">
              <Button type="button" onClick={() => void saveFeedback()} disabled={saving}>
                {saving ? 'Submitting…' : 'Submit'}
              </Button>
            </Feature>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </RecruitmentPageShell>
  )
}

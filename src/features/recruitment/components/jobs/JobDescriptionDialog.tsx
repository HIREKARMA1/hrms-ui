import { Loader2 } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

import { useOptionalFeatureAccess } from '@/features/rbac/hooks/useFeatureAccess'

import { useUpdateJobDescriptionMutation } from '../../api/jobsApi'
import type { BackendJob } from '../../api/jobsApi.types'
import { validateJobDescriptionSaveInput } from '../../utils/jobDescriptionDialog'
import { createSubmitGuard, submitUpdateJobDescription } from '../../utils/jobMutations'

type JobDescriptionDialogProps = {
  job: BackendJob | null
  onOpenChange: (open: boolean) => void
  onSaved: (job: BackendJob) => void
}

export function JobDescriptionDialog({
  job,
  onOpenChange,
  onSaved,
}: JobDescriptionDialogProps) {
  const { canAccess } = useOptionalFeatureAccess()
  const canManage = canAccess('recruitment.manage')
  const [updateDescription] = useUpdateJobDescriptionMutation()
  const [description, setDescription] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [guard] = useState(() => createSubmitGuard())
  const lastSyncedDescription = useRef('')

  useEffect(() => {
    if (!job) {
      setDescription('')
      setError(null)
      setSubmitting(false)
      lastSyncedDescription.current = ''
      return
    }

    const incoming = job.description
    const isPristine =
      lastSyncedDescription.current === '' || description === lastSyncedDescription.current
    if (isPristine) {
      setDescription(incoming)
      lastSyncedDescription.current = incoming
      setError(null)
    }
  }, [job, description])

  const handleClose = () => {
    if (submitting) return
    setError(null)
    onOpenChange(false)
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (submitting) return

    if (!canManage) {
      setError('You do not have permission to edit job descriptions.')
      return
    }

    const validated = validateJobDescriptionSaveInput({
      jobId: job?.id,
      description,
      originalDescription: job?.description ?? '',
    })
    if (!validated.ok) {
      if (validated.reason === 'unchanged') {
        handleClose()
        return
      }
      setError(validated.message)
      return
    }

    setError(null)
    setSubmitting(true)
    const outcome = await submitUpdateJobDescription({
      id: validated.id,
      description: validated.description,
      originalDescription: job?.description ?? '',
      guard,
      send: (arg) => updateDescription(arg),
    })
    setSubmitting(false)

    if (outcome.status === 'busy') return
    if (outcome.status === 'unchanged') {
      handleClose()
      return
    }
    if (outcome.status === 'invalid' || outcome.status === 'error') {
      setError(outcome.message)
      return
    }

    lastSyncedDescription.current = outcome.job.description
    setDescription(outcome.job.description)
    onSaved(outcome.job)
    onOpenChange(false)
  }

  return (
    <Dialog
      open={Boolean(job)}
      onOpenChange={(next) => {
        if (submitting) return
        if (!next) handleClose()
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Update job description</DialogTitle>
          <DialogDescription>
            {job ? `Description for ${job.title}. Unchanged text is not sent.` : 'Edit description.'}
          </DialogDescription>
        </DialogHeader>

        <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)} noValidate>
          <div className="space-y-2">
            <Label htmlFor="job-desc-edit">Description</Label>
            <Textarea
              id="job-desc-edit"
              rows={8}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              disabled={submitting || !job}
            />
          </div>

          {error ? (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600"
            >
              {error}
            </p>
          ) : null}

          <DialogFooter>
            <Button type="button" variant="outline" disabled={submitting} onClick={handleClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting || !job}>
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                'Save description'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

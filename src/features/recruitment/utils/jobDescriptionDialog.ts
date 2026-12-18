import type { BackendJob } from '../api/jobsApi.types'

/**
 * Dialog open state must follow the explicit target, not RTK Query cache.
 * After close, `descriptionTarget` is null but `useGetJobQuery` can still expose
 * cached `data` — using that alone would keep the modal stuck open.
 */
export function resolveJobDescriptionDialogJob(
  target: BackendJob | null,
  refreshed: BackendJob | undefined,
): BackendJob | null {
  if (!target) return null
  return refreshed ?? target
}

export type DescriptionDialogAction =
  | { type: 'close' }
  | { type: 'cancel' }
  | { type: 'save' }

/** Close / Cancel must never trigger the description mutation. */
export function descriptionDialogActionCallsApi(action: DescriptionDialogAction): boolean {
  return action.type === 'save'
}

export function validateJobDescriptionSaveInput(input: {
  jobId: string | undefined | null
  description: string
  originalDescription: string
}):
  | { ok: true; id: string; description: string }
  | { ok: false; reason: 'missing-id' | 'invalid' | 'unchanged'; message: string } {
  const id = input.jobId?.trim() ?? ''
  if (!id) {
    return {
      ok: false,
      reason: 'missing-id',
      message: 'This job is missing an id and cannot be updated.',
    }
  }

  const description = input.description.trim()
  if (!description) {
    return { ok: false, reason: 'invalid', message: 'Description is required.' }
  }
  if (description.length > 20000) {
    return {
      ok: false,
      reason: 'invalid',
      message: 'Description must be at most 20000 characters.',
    }
  }
  if (description === input.originalDescription.trim()) {
    return { ok: false, reason: 'unchanged', message: '' }
  }

  return { ok: true, id, description }
}

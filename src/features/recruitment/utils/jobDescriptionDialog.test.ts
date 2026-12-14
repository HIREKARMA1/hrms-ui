import { describe, expect, it, vi } from 'vitest'

import type { BackendJob } from '../api/jobsApi.types'
import { createSubmitGuard, submitUpdateJobDescription } from './jobMutations'
import {
  descriptionDialogActionCallsApi,
  resolveJobDescriptionDialogJob,
  validateJobDescriptionSaveInput,
} from './jobDescriptionDialog'

const JOB: BackendJob = {
  id: 'job-1',
  title: 'Frontend Engineer',
  department: null,
  employmentType: 'FULL_TIME',
  location: 'Bengaluru',
  workMode: 'HYBRID',
  openings: 1,
  minExperienceYears: null,
  maxExperienceYears: null,
  salaryMin: null,
  salaryMax: null,
  salaryCurrency: null,
  description: 'Build HRMS UI',
  requirements: null,
  skills: [],
  applicationDeadline: null,
  referenceName: null,
  referenceEmail: null,
  status: 'DRAFT',
  isActive: true,
  applicationCount: 0,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-02T00:00:00.000Z',
  history: [],
}

describe('resolveJobDescriptionDialogJob', () => {
  it('keeps the modal open while a target is selected', () => {
    expect(resolveJobDescriptionDialogJob(JOB, undefined)).toEqual(JOB)
    expect(
      resolveJobDescriptionDialogJob(JOB, { ...JOB, description: 'Refreshed text' }),
    ).toEqual({ ...JOB, description: 'Refreshed text' })
  })

  it('closes when X/Cancel clear the target even if query cache still has data', () => {
    // Regression: previously `descriptionRefresh.data ?? descriptionTarget` kept the dialog open.
    expect(resolveJobDescriptionDialogJob(null, JOB)).toBeNull()
  })

  it('reopens with the latest saved description from the refresh query', () => {
    const saved = { ...JOB, description: 'Latest saved description' }
    expect(resolveJobDescriptionDialogJob(JOB, saved)?.description).toBe(
      'Latest saved description',
    )
  })
})

describe('description dialog actions', () => {
  it('does not call the API for Close or Cancel', () => {
    expect(descriptionDialogActionCallsApi({ type: 'close' })).toBe(false)
    expect(descriptionDialogActionCallsApi({ type: 'cancel' })).toBe(false)
  })

  it('calls the API only for Save', () => {
    expect(descriptionDialogActionCallsApi({ type: 'save' })).toBe(true)
  })
})

describe('validateJobDescriptionSaveInput', () => {
  it('rejects a missing job id without preparing a mutation payload', () => {
    expect(
      validateJobDescriptionSaveInput({
        jobId: '',
        description: 'Updated description',
        originalDescription: JOB.description,
      }),
    ).toEqual({
      ok: false,
      reason: 'missing-id',
      message: 'This job is missing an id and cannot be updated.',
    })
  })

  it('rejects empty descriptions', () => {
    expect(
      validateJobDescriptionSaveInput({
        jobId: JOB.id,
        description: '   ',
        originalDescription: JOB.description,
      }).ok,
    ).toBe(false)
  })

  it('treats unchanged text as a no-op close path', () => {
    expect(
      validateJobDescriptionSaveInput({
        jobId: JOB.id,
        description: `  ${JOB.description}  `,
        originalDescription: JOB.description,
      }),
    ).toMatchObject({ ok: false, reason: 'unchanged' })
  })

  it('accepts a valid edited description', () => {
    expect(
      validateJobDescriptionSaveInput({
        jobId: JOB.id,
        description: '  Updated description  ',
        originalDescription: JOB.description,
      }),
    ).toEqual({
      ok: true,
      id: 'job-1',
      description: 'Updated description',
    })
  })
})

describe('save description mutation outcomes', () => {
  it('calls the description mutation for a valid save', async () => {
    const send = vi.fn((arg: { id: string; body: { description: string } }) => ({
      unwrap: async () => ({ ...JOB, description: arg.body.description }),
    }))

    const outcome = await submitUpdateJobDescription({
      id: JOB.id,
      description: 'Updated description',
      originalDescription: JOB.description,
      guard: createSubmitGuard(),
      send,
    })

    expect(send).toHaveBeenCalledWith({
      id: 'job-1',
      body: { description: 'Updated description' },
    })
    expect(outcome).toMatchObject({
      status: 'success',
      job: { description: 'Updated description' },
    })
  })

  it('keeps the dialog open path on API failure by returning an error outcome', async () => {
    const send = vi.fn(() => ({
      unwrap: async () => {
        throw { status: 500, data: { message: 'Server unavailable' } }
      },
    }))

    const outcome = await submitUpdateJobDescription({
      id: JOB.id,
      description: 'Updated description',
      originalDescription: JOB.description,
      guard: createSubmitGuard(),
      send,
    })

    expect(outcome.status).toBe('error')
    if (outcome.status === 'error') {
      expect(outcome.message).toContain('Server unavailable')
    }
  })

  it('prevents duplicate submissions while a save is in flight', async () => {
    const guard = createSubmitGuard()
    let release!: () => void
    const pending = new Promise<BackendJob>((resolve) => {
      release = () => resolve({ ...JOB, description: 'Updated description' })
    })
    const send = vi.fn(() => ({ unwrap: () => pending }))

    const first = submitUpdateJobDescription({
      id: JOB.id,
      description: 'Updated description',
      originalDescription: JOB.description,
      guard,
      send,
    })
    const second = await submitUpdateJobDescription({
      id: JOB.id,
      description: 'Updated description again',
      originalDescription: JOB.description,
      guard,
      send,
    })

    expect(second).toEqual({ status: 'busy' })
    expect(send).toHaveBeenCalledTimes(1)
    release()
    await expect(first).resolves.toMatchObject({ status: 'success' })
  })

  it('does not call the API when Cancel/Close would discard unsaved edits', () => {
    const send = vi.fn()
    // Close/Cancel only clear the target; they never invoke submitUpdateJobDescription.
    expect(descriptionDialogActionCallsApi({ type: 'cancel' })).toBe(false)
    expect(descriptionDialogActionCallsApi({ type: 'close' })).toBe(false)
    expect(send).not.toHaveBeenCalled()
  })
})

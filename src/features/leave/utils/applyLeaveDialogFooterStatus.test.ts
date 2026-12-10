import { describe, expect, it } from 'vitest'

import { applyLeaveDialogFooterStatus, applyLeaveSubmitDisabledTitle } from './applyLeaveDialogFooterStatus'

describe('applyLeaveDialogFooterStatus', () => {
  it('treats missing reason as muted before submit attempt', () => {
    const status = applyLeaveDialogFooterStatus({
      hasDates: true,
      hasReason: false,
      preview: { errors: ['Reason is required.'], warnings: [], daysCounted: 1, extraLwpDays: 0, coverageWarnings: [] },
      validationAttempted: false,
    })
    expect(status.tone).toBe('muted')
    expect(status.jumpTo).toBe('reason')
  })

  it('prioritises validation errors after submit attempt', () => {
    const status = applyLeaveDialogFooterStatus({
      hasDates: true,
      hasReason: false,
      preview: { errors: ['Reason is required.'], warnings: [], daysCounted: 1, extraLwpDays: 0, coverageWarnings: [] },
      validationAttempted: true,
    })
    expect(status.tone).toBe('error')
    expect(status.jumpTo).toBe('reason')
  })

  it('prompts for subject in email compose mode', () => {
    const status = applyLeaveDialogFooterStatus({
      hasDates: true,
      hasReason: true,
      hasSubject: false,
      requireSubject: true,
      preview: { errors: [], warnings: [], daysCounted: 1, extraLwpDays: 0, coverageWarnings: [] },
    })
    expect(status.jumpTo).toBe('subject')
    expect(status.message).toContain('subject')
  })

  it('shows warning tone when only warnings remain', () => {
    const status = applyLeaveDialogFooterStatus({
      hasDates: true,
      hasReason: true,
      preview: {
        errors: [],
        warnings: ['0.5 day(s) exceed the available balance and will be recorded as loss of pay.'],
        daysCounted: 0.5,
        extraLwpDays: 0.5,
        coverageWarnings: [],
      },
    })
    expect(status.tone).toBe('warning')
    expect(status.message).toContain('Warnings')
  })
})

describe('applyLeaveSubmitDisabledTitle', () => {
  it('returns first preview error', () => {
    expect(
      applyLeaveSubmitDisabledTitle({
        hasDates: true,
        hasReason: true,
        preview: { errors: ['Dates overlap another pending or approved request.'], warnings: [], daysCounted: 1, extraLwpDays: 0, coverageWarnings: [] },
      }),
    ).toBe('Dates overlap another pending or approved request.')
  })
})
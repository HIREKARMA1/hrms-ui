import { describe, expect, it } from 'vitest'

import { applyLeaveDisplayPreview, applyLeavePreviewErrorsForDisplay } from './applyLeaveValidationDisplay'

describe('applyLeavePreviewErrorsForDisplay', () => {
  it('hides reason required until validation attempted', () => {
    const errors = ['Reason is required.', 'Dates overlap another pending or approved request.']
    expect(applyLeavePreviewErrorsForDisplay(errors, false)).toEqual([
      'Dates overlap another pending or approved request.',
    ])
    expect(applyLeavePreviewErrorsForDisplay(errors, true)).toEqual(errors)
  })
})

describe('applyLeaveDisplayPreview', () => {
  it('returns null for null preview', () => {
    expect(applyLeaveDisplayPreview(null, false)).toBeNull()
  })
})
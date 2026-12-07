import { describe, expect, it } from 'vitest'

import { isLeaveComposePreviewEndpointMissing } from './leaveComposePreview'

describe('isLeaveComposePreviewEndpointMissing', () => {
  it('detects legacy server treating compose-preview as leave id', () => {
    expect(
      isLeaveComposePreviewEndpointMissing({
        status: 404,
        data: { message: 'Leave request not found' },
      }),
    ).toBe(true)
  })

  it('does not treat employee not found as missing endpoint', () => {
    expect(
      isLeaveComposePreviewEndpointMissing({
        status: 404,
        data: { message: 'Employee not found' },
      }),
    ).toBe(false)
  })
})
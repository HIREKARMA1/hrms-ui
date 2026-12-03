import { describe, expect, it } from 'vitest'

import { parseEmployeeCreateSaveError } from './employeeCreateSaveErrors'

describe('parseEmployeeCreateSaveError', () => {
  it('maps unknown biometric device to friendly copy', () => {
    const parsed = parseEmployeeCreateSaveError({
      status: 400,
      data: {
        message:
          "deviceId '45' is not an onboarded biometric device. Register it with POST /attendance/biometric/devices first.",
        error: 'Bad Request',
        statusCode: 400,
      },
    })

    expect(parsed.title).toBe('Biometric device not registered')
    expect(parsed.summary).toContain('45')
    expect(parsed.step).toBe('compliance')
    expect(parsed.enteredValue).toBe('45')
    expect(parsed.hints.some((h) => h.includes('Employee ID on device'))).toBe(true)
    expect(parsed.summary).not.toContain('POST /')
  })
})
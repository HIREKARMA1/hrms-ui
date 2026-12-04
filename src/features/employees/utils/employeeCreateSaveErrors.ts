import type { SerializedError } from '@reduxjs/toolkit'
import type { FetchBaseQueryError } from '@reduxjs/toolkit/query'

import { getApiErrorMessage } from '@/services/api/errors'

import type { EmployeeRegistrationStepId } from './employeeRegistrationSteps'
import { looksLikePunchUserId } from './employeeBiometricDeviceUx'

export type EmployeeCreateSaveError = {
  title: string
  summary: string
  hints: string[]
  step?: EmployeeRegistrationStepId
  enteredValue?: string
}

function stripApiPaths(text: string): string {
  return text
    .replace(/\s*Register it with POST\s+\S+\s+first\.?/gi, '.')
    .replace(/POST\s+\S+/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim()
}

function extractQuotedDeviceId(message: string): string | undefined {
  const match = message.match(/deviceId\s+'([^']+)'/i)
  return match?.[1]
}

export function parseEmployeeCreateSaveError(error: unknown): EmployeeCreateSaveError {
  const raw = getApiErrorMessage(
    error as FetchBaseQueryError | SerializedError,
    'Could not register the employee.',
  )
  const cleaned = stripApiPaths(raw)

  if (/not an onboarded biometric device/i.test(raw)) {
    const entered = extractQuotedDeviceId(raw) ?? ''
    const hints = [
      'Biometric device code = the attendance machine registered in HRMS (example: TW1KDW0010250461).',
      'On step Compliance & device, use Pick registered device, or register the machine under Attendance → Settings → Biometric devices.',
    ]
    if (entered && looksLikePunchUserId(entered)) {
      hints.push(
        `If “${entered}” is this employee’s punch number on the device, enter it under Employee ID on device — not in the device code field.`,
      )
    }
    return {
      title: 'Biometric device not registered',
      summary: entered
        ? `The value “${entered}” is not a registered biometric device in HRMS.`
        : 'The biometric device code is not registered in HRMS.',
      hints,
      step: 'compliance',
      enteredValue: entered || undefined,
    }
  }

  return {
    title: 'Could not register employee',
    summary: cleaned,
    hints: ['Review the details on the Review step and try again.', 'Contact your HRMS administrator if this keeps happening.'],
  }
}
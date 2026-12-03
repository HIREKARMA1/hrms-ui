import {
  employeeCreateExtrasSchema,
  employeeCreateProfileSchema,
} from '../validation/employeeForm.schema'
import type { EmployeeCreateExtras } from '../api/employeeMappers'
import { SERVER_EMPLOYMENT_STATUSES } from '../api/employeeMappers'
import type { EmployeeProfileFormState } from '../types/employeeProfile.types'
import { validateEmployeeCreate } from '../validation/employeeForm.schema'
import { EMPLOYEE_DOCUMENT_FIELDS } from '../api/employeeApi.types'
import { deviceCodeNotInListMessage, punchIdWarning } from './employeeBiometricDeviceUx'

export type RegistrationStepErrorOptions = {
  /** Active onboarded device codes from GET biometric devices (when list is available). */
  knownDeviceCodes?: string[]
}

export const EMPLOYEE_REGISTRATION_STEPS = [
  { id: 'identity', title: 'Identity', description: 'Name, photo and personal details stored on the employee record.' },
  { id: 'employment', title: 'Employment', description: 'Department, role, dates and work contact (email and mobile).' },
  { id: 'address', title: 'Address', description: 'Permanent address sent as JSON on create; current address is optional.' },
  { id: 'compliance', title: 'Compliance & device', description: 'KYC, bank, biometric device link and optional documents.' },
  { id: 'review', title: 'Review', description: 'Confirm details before onboarding.' },
] as const

export type EmployeeRegistrationStepId = (typeof EMPLOYEE_REGISTRATION_STEPS)[number]['id']

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

function flattenZod(error: { issues: Array<{ message: string }> }): string[] {
  return error.issues.map((issue) => issue.message)
}

export function registrationStepErrors(
  step: EmployeeRegistrationStepId,
  form: EmployeeProfileFormState,
  extras: EmployeeCreateExtras,
  options?: RegistrationStepErrorOptions,
): string[] {
  if (step === 'review') return []

  const errors: string[] = []

  if (step === 'identity') {
    const partial = employeeCreateProfileSchema
      .pick({
        employeeCode: true,
        firstName: true,
        lastName: true,
        bloodGroup: true,
        dateOfBirth: true,
      })
      .safeParse(form)
    if (!partial.success) errors.push(...flattenZod(partial.error))
    if (!isHttpUrl(form.profilePictureUrl.trim())) {
      errors.push('Profile Photo is required. Upload a photo first.')
    }
  }

  if (step === 'employment') {
    const partial = employeeCreateProfileSchema
      .pick({
        designation: true,
        dateOfJoining: true,
        workEmail: true,
        personalMobile: true,
        employmentStatus: true,
      })
      .safeParse(form)
    if (!partial.success) errors.push(...flattenZod(partial.error))
    if (!extras.departmentId.trim()) errors.push('Department is required.')
    if (!SERVER_EMPLOYMENT_STATUSES.includes(form.employmentStatus)) {
      errors.push(`Employment Status "${form.employmentStatus}" cannot be stored by the server.`)
    }
  }

  if (step === 'address') {
    const partial = employeeCreateProfileSchema
      .pick({
        permanentAddress: true,
        city: true,
        state: true,
        country: true,
        pinCode: true,
      })
      .safeParse(form)
    if (!partial.success) errors.push(...flattenZod(partial.error))
  }

  if (step === 'compliance') {
    const partial = employeeCreateExtrasSchema.safeParse(extras)
    if (!partial.success) errors.push(...flattenZod(partial.error))
    const punchWarning = punchIdWarning(extras.deviceId)
    if (punchWarning) errors.push(punchWarning)
    const codes = options?.knownDeviceCodes
    const deviceCode = extras.deviceId.trim()
    if (codes && codes.length > 0 && deviceCode && !codes.includes(deviceCode)) {
      errors.push(deviceCodeNotInListMessage(deviceCode))
    }
    for (const { field, label } of EMPLOYEE_DOCUMENT_FIELDS) {
      const file = extras.documents[field]
      if (!file) continue
      const DOC_MIME = new Set(['application/pdf', 'image/jpeg', 'image/png', 'image/webp'])
      if (!DOC_MIME.has(file.type)) errors.push(`${label} must be a PDF, JPEG, PNG or WebP file.`)
    }
  }

  return errors
}

export function canAdvanceRegistrationStep(
  step: EmployeeRegistrationStepId,
  form: EmployeeProfileFormState,
  extras: EmployeeCreateExtras,
  options?: RegistrationStepErrorOptions,
): boolean {
  return registrationStepErrors(step, form, extras, options).length === 0
}

export function allRegistrationErrors(
  form: EmployeeProfileFormState,
  extras: EmployeeCreateExtras,
  options?: RegistrationStepErrorOptions,
): string[] {
  const result = validateEmployeeCreate(form, extras)
  const errors = result.ok ? [] : [...result.errors]
  const punch = punchIdWarning(extras.deviceId)
  if (punch && !errors.includes(punch)) errors.push(punch)
  const deviceCode = extras.deviceId.trim()
  const codes = options?.knownDeviceCodes
  if (codes && codes.length > 0 && deviceCode && !codes.includes(deviceCode)) {
    const listMsg = deviceCodeNotInListMessage(deviceCode)
    if (!errors.includes(listMsg)) errors.push(listMsg)
  }
  return errors
}
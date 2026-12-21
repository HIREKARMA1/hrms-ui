/**
 * Client-side checks aligned with hrms-server create-user / update-user /
 * assign-user-roles schemas. The server remains authoritative.
 */

import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '@/features/auth/utils/passwordReset'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export type CreateUserFormErrors = {
  email?: string
  password?: string
  confirmPassword?: string
  employeeId?: string
  roleId?: string
}

export type UpdateUserFormErrors = {
  email?: string
  employeeId?: string
  form?: string
}

export type AdminUpdateUserFormErrors = {
  employee?: string
  newEmail?: string
  password?: string
  confirmPassword?: string
  form?: string
}

export function validateCreateUserForm(input: {
  email: string
  password: string
  confirmPassword: string
}): CreateUserFormErrors {
  const errors: CreateUserFormErrors = {}
  const email = input.email.trim()
  if (!email) errors.email = 'Email is required.'
  else if (!EMAIL_PATTERN.test(email)) errors.email = 'Enter a valid email address.'

  if (!input.password) errors.password = 'Password is required.'
  else if (input.password.length < PASSWORD_MIN_LENGTH) {
    errors.password = `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`
  } else if (input.password.length > PASSWORD_MAX_LENGTH) {
    errors.password = `Password must be at most ${PASSWORD_MAX_LENGTH} characters.`
  }

  if (!input.confirmPassword) errors.confirmPassword = 'Please confirm the password.'
  else if (input.password && input.confirmPassword !== input.password) {
    errors.confirmPassword = 'Passwords do not match.'
  }

  return errors
}

export function validateUpdateUserForm(input: {
  email: string
  employeeId: string
  clearEmployee: boolean
  originalEmail: string
  originalEmployeeId: string | null
}): UpdateUserFormErrors {
  const errors: UpdateUserFormErrors = {}
  const email = input.email.trim()
  if (!email) errors.email = 'Email is required.'
  else if (!EMAIL_PATTERN.test(email)) errors.email = 'Enter a valid email address.'

  const nextEmployeeId = input.clearEmployee ? null : input.employeeId.trim() || null
  const emailChanged = email !== input.originalEmail
  const employeeChanged = nextEmployeeId !== input.originalEmployeeId

  if (!emailChanged && !employeeChanged) {
    errors.form = 'Change the email or employee link before saving.'
  }

  return errors
}

/**
 * Validation for the Admin Update User modal: optional new email and/or
 * password, plus optional role assignment handled separately by the submitter.
 */
export function validateAdminUpdateUserForm(input: {
  hasLinkedUser: boolean
  newEmail: string
  password: string
  confirmPassword: string
  roleChanging: boolean
  punchModeChanging?: boolean
}): AdminUpdateUserFormErrors {
  const errors: AdminUpdateUserFormErrors = {}

  if (!input.hasLinkedUser) {
    errors.employee = 'Select an employee that already has a linked user account.'
    return errors
  }

  const newEmail = input.newEmail.trim()
  if (newEmail && !EMAIL_PATTERN.test(newEmail)) {
    errors.newEmail = 'Enter a valid email address.'
  }

  const hasPassword = Boolean(input.password)
  const hasConfirm = Boolean(input.confirmPassword)

  if (hasPassword || hasConfirm) {
    if (!input.password) {
      errors.password = 'Enter a new password, or leave both password fields blank.'
    } else if (input.password.length < PASSWORD_MIN_LENGTH) {
      errors.password = `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`
    } else if (input.password.length > PASSWORD_MAX_LENGTH) {
      errors.password = `Password must be at most ${PASSWORD_MAX_LENGTH} characters.`
    }

    if (!input.confirmPassword) {
      errors.confirmPassword = 'Please confirm the new password.'
    } else if (input.password && input.confirmPassword !== input.password) {
      errors.confirmPassword = 'Passwords do not match.'
    }
  }

  if (
    !newEmail &&
    !hasPassword &&
    !hasConfirm &&
    !input.roleChanging &&
    !input.punchModeChanging &&
    !errors.employee &&
    !errors.newEmail &&
    !errors.password &&
    !errors.confirmPassword
  ) {
    errors.form = 'Change the email, password, punch location or role before saving.'
  }

  return errors
}

export { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH }

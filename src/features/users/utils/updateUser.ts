/**
 * Admin update-user flow: optional email/password PATCH plus optional role assign.
 * Empty email/password fields are omitted so existing values are preserved.
 */

import type { BackendUser, EmployeePunchMode, UpdateUserBody } from '../api/usersApi.types'
import { getUserErrorMessage } from '../api/usersApi'
import {
  validateAdminUpdateUserForm,
  type AdminUpdateUserFormErrors,
} from './userFormValidation'
import { createSubmitGuard, type SubmitGuard } from './registerUser'

export { createSubmitGuard }
export type { SubmitGuard }

export type UpdateUserSend = {
  update: (arg: { id: string; body: UpdateUserBody }) => {
    unwrap: () => Promise<BackendUser>
  }
  assignRoles: (arg: { id: string; body: { roleIds: string[] } }) => {
    unwrap: () => Promise<BackendUser>
  }
}

export type UpdateUserOutcome =
  | { status: 'busy' }
  | { status: 'invalid'; errors: AdminUpdateUserFormErrors }
  | { status: 'success'; user: BackendUser; detail: string }
  | { status: 'error'; message: string; updatedUser?: BackendUser }

export async function submitUpdateUser(input: {
  userId: string
  currentEmail: string
  newEmail: string
  password: string
  confirmPassword: string
  /** When set and not already assigned, POST /users/:id/roles after PATCH. */
  roleId?: string | null
  /** Sent only when it differs from `currentPunchMode`. */
  punchMode?: EmployeePunchMode | null
  currentPunchMode?: EmployeePunchMode | null
  send: UpdateUserSend
  guard: SubmitGuard
}): Promise<UpdateUserOutcome> {
  if (!input.guard.tryEnter()) return { status: 'busy' }
  try {
    const roleId = input.roleId?.trim() || null
    const punchModeChanging = Boolean(
      input.punchMode && input.punchMode !== (input.currentPunchMode ?? 'OFFICE'),
    )
    const errors = validateAdminUpdateUserForm({
      punchModeChanging,
      hasLinkedUser: Boolean(input.userId),
      newEmail: input.newEmail,
      password: input.password,
      confirmPassword: input.confirmPassword,
      roleChanging: Boolean(roleId),
    })
    if (
      errors.employee ||
      errors.newEmail ||
      errors.password ||
      errors.confirmPassword ||
      errors.form
    ) {
      return { status: 'invalid', errors }
    }

    const body: UpdateUserBody = {}
    const nextEmail = input.newEmail.trim().toLowerCase()
    if (nextEmail && nextEmail !== input.currentEmail.trim().toLowerCase()) {
      body.email = nextEmail
    }
    if (input.password) {
      body.password = input.password
    }
    if (punchModeChanging && input.punchMode) {
      body.punchMode = input.punchMode
    }

    const hasProfileChange =
      body.email !== undefined || body.password !== undefined || body.punchMode !== undefined
    let user: BackendUser | undefined
    const parts: string[] = []

    if (hasProfileChange) {
      user = await input.send.update({ id: input.userId, body }).unwrap()
      if (body.email) parts.push('email')
      if (body.password) parts.push('password')
      if (body.punchMode) parts.push('punch location')
    }

    if (roleId) {
      try {
        user = await input.send
          .assignRoles({ id: input.userId, body: { roleIds: [roleId] } })
          .unwrap()
        parts.push('role')
      } catch (error) {
        return {
          status: 'error',
          message: getUserErrorMessage(
            error,
            hasProfileChange
              ? 'Profile was updated, but the selected role could not be assigned.'
              : 'Could not assign the selected role.',
          ),
          updatedUser: user,
        }
      }
    }

    if (!user) {
      return {
        status: 'invalid',
        errors: {
          form: 'Change the email, password, punch location or role before saving.',
        },
      }
    }

    const detail =
      parts.length === 0
        ? 'User updated.'
        : `Updated ${parts.join(', ')}.`

    return { status: 'success', user, detail }
  } catch (error) {
    return {
      status: 'error',
      message: getUserErrorMessage(error, 'Could not update the user. Please try again.'),
    }
  } finally {
    input.guard.leave()
  }
}

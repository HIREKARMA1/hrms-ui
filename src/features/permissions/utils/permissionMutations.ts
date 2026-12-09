/**
 * Shared submit helper for permission update (testable without React).
 */
import { createSubmitGuard, type SubmitGuard } from '@/features/auth/utils/passwordReset'

import {
  getPermissionErrorMessage,
} from '../api/permissionsApi'
import type {
  BackendPermission,
  UpdatePermissionBody,
} from '../api/permissionsApi.types'
import {
  normalizePermissionCode,
  normalizePermissionModule,
  validateUpdatePermissionForm,
  type UpdatePermissionFormErrors,
} from './permissionFormValidation'

export { createSubmitGuard }
export type { SubmitGuard }

export type UpdatePermissionOutcome =
  | { status: 'busy' }
  | { status: 'invalid'; errors: UpdatePermissionFormErrors }
  | { status: 'success'; permission: BackendPermission }
  | { status: 'error'; message: string }

export async function submitUpdatePermission(input: {
  id: string
  code: string
  module: string
  description: string
  clearDescription: boolean
  original: BackendPermission
  guard: SubmitGuard
  send: (arg: { id: string; body: UpdatePermissionBody }) => {
    unwrap: () => Promise<BackendPermission>
  }
}): Promise<UpdatePermissionOutcome> {
  if (!input.guard.tryEnter()) return { status: 'busy' }
  try {
    const errors = validateUpdatePermissionForm({
      code: input.code,
      module: input.module,
      description: input.description,
      clearDescription: input.clearDescription,
      originalCode: input.original.code,
      originalModule: input.original.module,
      originalDescription: input.original.description,
    })
    if (errors.code || errors.module || errors.description || errors.form) {
      return { status: 'invalid', errors }
    }

    const body: UpdatePermissionBody = {}
    const nextCode = normalizePermissionCode(input.code)
    if (nextCode !== input.original.code) body.code = nextCode

    const nextModule = normalizePermissionModule(input.module)
    if (nextModule !== input.original.module) body.module = nextModule

    const nextDescription = input.clearDescription
      ? null
      : input.description.trim() || null
    if (nextDescription !== input.original.description) {
      body.description = nextDescription
    }

    const permission = await input.send({ id: input.id, body }).unwrap()
    return { status: 'success', permission }
  } catch (error) {
    return {
      status: 'error',
      message: getPermissionErrorMessage(error, 'Could not update this permission.'),
    }
  } finally {
    input.guard.leave()
  }
}

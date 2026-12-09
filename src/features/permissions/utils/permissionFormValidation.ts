export const PERMISSION_CODE_MAX = 128
export const PERMISSION_MODULE_MAX = 64
export const PERMISSION_DESCRIPTION_MAX = 500

const PERMISSION_CODE_PATTERN = /^[a-z][a-z0-9_]{0,62}:[a-z][a-z0-9_]{0,62}$/
const PERMISSION_MODULE_PATTERN = /^[a-z][a-z0-9_]{0,63}$/

export type UpdatePermissionFormErrors = {
  code?: string
  module?: string
  description?: string
  form?: string
}

export function normalizePermissionCode(value: string): string {
  return value.trim().toLowerCase()
}

export function normalizePermissionModule(value: string): string {
  return value.trim().toLowerCase()
}

export function validateUpdatePermissionForm(input: {
  code: string
  module: string
  description: string
  clearDescription: boolean
  originalCode: string
  originalModule: string
  originalDescription: string | null
}): UpdatePermissionFormErrors {
  const errors: UpdatePermissionFormErrors = {}
  const code = normalizePermissionCode(input.code)
  const moduleName = normalizePermissionModule(input.module)
  const description = input.clearDescription ? null : input.description.trim() || null

  if (!code) {
    errors.code = 'Permission code is required'
  } else if (code.length > PERMISSION_CODE_MAX) {
    errors.code = `Permission code must be at most ${PERMISSION_CODE_MAX} characters`
  } else if (!PERMISSION_CODE_PATTERN.test(code)) {
    errors.code = 'Use module:action in lowercase snake_case (e.g. users:read)'
  }

  if (!moduleName) {
    errors.module = 'Module is required'
  } else if (moduleName.length > PERMISSION_MODULE_MAX) {
    errors.module = `Module must be at most ${PERMISSION_MODULE_MAX} characters`
  } else if (!PERMISSION_MODULE_PATTERN.test(moduleName)) {
    errors.module = 'Module must be lowercase snake_case'
  }

  if (!input.clearDescription && input.description.trim().length > PERMISSION_DESCRIPTION_MAX) {
    errors.description = `Description must be at most ${PERMISSION_DESCRIPTION_MAX} characters`
  }

  const unchanged =
    code === input.originalCode &&
    moduleName === input.originalModule &&
    description === input.originalDescription

  if (!errors.code && !errors.module && !errors.description && unchanged) {
    errors.form = 'Change at least one field before saving'
  }

  return errors
}

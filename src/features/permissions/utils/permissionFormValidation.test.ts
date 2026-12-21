import { describe, expect, it } from 'vitest'

import {
  normalizePermissionCode,
  validateUpdatePermissionForm,
} from './permissionFormValidation'

describe('validateUpdatePermissionForm', () => {
  const original = {
    originalCode: 'users:read',
    originalModule: 'users',
    originalDescription: 'View users',
  }

  it('accepts valid edits', () => {
    expect(
      validateUpdatePermissionForm({
        code: 'Users:View',
        module: 'Accounts',
        description: 'View accounts',
        clearDescription: false,
        ...original,
      }),
    ).toEqual({})
  })

  it('rejects invalid code/module and unchanged forms', () => {
    expect(
      validateUpdatePermissionForm({
        code: 'users',
        module: 'users',
        description: 'View users',
        clearDescription: false,
        ...original,
      }).code,
    ).toMatch(/module:action/)

    expect(
      validateUpdatePermissionForm({
        code: 'users:read',
        module: 'Bad Module',
        description: 'View users',
        clearDescription: false,
        ...original,
      }).module,
    ).toMatch(/snake_case/)

    expect(
      validateUpdatePermissionForm({
        code: 'users:read',
        module: 'users',
        description: 'View users',
        clearDescription: false,
        ...original,
      }).form,
    ).toMatch(/at least one field/i)
  })

  it('normalizes codes to lowercase', () => {
    expect(normalizePermissionCode(' Users:Read ')).toBe('users:read')
  })
})

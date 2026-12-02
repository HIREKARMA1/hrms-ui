import { describe, expect, it } from 'vitest'

import type { EmployeeRecord } from '../api/employeeMappers'
import {
  canFetchLinkedEmployeeFromApi,
  canFetchUserProfileFromApi,
  hasFullEmployeeSelfServiceRecord,
  profileDisplayName,
  profileInitials,
} from './employeeProfileDisplay'

describe('employeeProfileDisplay', () => {
  it('builds initials without throwing when names are missing', () => {
    expect(profileInitials({ firstName: undefined as unknown as string, lastName: '' })).toBe('')
    expect(profileInitials({ firstName: 'Nitish', lastName: 'Nanda' })).toBe('NN')
  })

  it('formats display name safely', () => {
    expect(profileDisplayName({ firstName: '', lastName: '' })).toBe('My profile')
    expect(profileDisplayName({ firstName: 'A', lastName: 'B' })).toBe('A B')
  })

  it('detects employees:read + linked id for GET /employees/{id}', () => {
    expect(canFetchLinkedEmployeeFromApi(null)).toBe(false)
    expect(canFetchLinkedEmployeeFromApi({ permissions: ['employees:read'] } as never)).toBe(false)
    expect(
      canFetchLinkedEmployeeFromApi({
        permissions: ['employees:read'],
        employeeId: 'emp-1',
      } as never),
    ).toBe(true)
  })

  it('detects users:read for GET /users/{id}', () => {
    expect(canFetchUserProfileFromApi(null)).toBe(false)
    expect(canFetchUserProfileFromApi({ permissions: ['leads:read'] } as never)).toBe(false)
    expect(canFetchUserProfileFromApi({ permissions: ['users:read'] } as never)).toBe(true)
  })

  it('requires server id and employee code for full record', () => {
    const base = {
      profile: { employeeCode: 'HK0021' },
      server: { id: 'emp-1' },
    } as EmployeeRecord
    expect(hasFullEmployeeSelfServiceRecord(base)).toBe(true)
    expect(hasFullEmployeeSelfServiceRecord(undefined)).toBe(false)
    expect(
      hasFullEmployeeSelfServiceRecord({
        ...base,
        profile: { ...base.profile, employeeCode: '' },
      } as EmployeeRecord),
    ).toBe(false)
  })
})
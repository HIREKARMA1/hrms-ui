import { describe, expect, it } from 'vitest'

import type { EmployeeRecord } from '../api/employeeMappers'
import { isEmployeeDirectorySort, sortEmployeeRecords } from './employeeDirectorySort'

function record(
  firstName: string,
  lastName: string,
  createdAt: string,
  employeeCode = firstName,
): EmployeeRecord {
  return {
    profile: { firstName, lastName, employeeCode },
    server: { createdAt },
  } as unknown as EmployeeRecord
}

const rows = [
  record('meera', 'Shah', '2026-03-01T10:00:00.000Z'),
  record('Arjun', 'Patel', '2026-05-01T10:00:00.000Z'),
  record('Zoya', 'Khan', '2026-01-01T10:00:00.000Z'),
  record('Bhavna', 'Iyer', '2026-04-01T10:00:00.000Z'),
]

const names = (list: EmployeeRecord[]) => list.map((r) => r.profile.firstName)

describe('sortEmployeeRecords', () => {
  it('sorts names A–Z case-insensitively', () => {
    expect(names(sortEmployeeRecords(rows, 'name-asc'))).toEqual([
      'Arjun',
      'Bhavna',
      'meera',
      'Zoya',
    ])
  })

  it('sorts names Z–A', () => {
    expect(names(sortEmployeeRecords(rows, 'name-desc'))).toEqual([
      'Zoya',
      'meera',
      'Bhavna',
      'Arjun',
    ])
  })

  it('sorts newest created first', () => {
    expect(names(sortEmployeeRecords(rows, 'created-desc'))).toEqual([
      'Arjun',
      'Bhavna',
      'meera',
      'Zoya',
    ])
  })

  it('sorts oldest created first', () => {
    expect(names(sortEmployeeRecords(rows, 'created-asc'))).toEqual([
      'Zoya',
      'meera',
      'Bhavna',
      'Arjun',
    ])
  })

  it('breaks name ties by employee code and does not mutate input', () => {
    const tied = [
      record('Ravi', 'Kumar', '2026-01-01T00:00:00.000Z', 'E002'),
      record('Ravi', 'Kumar', '2026-01-02T00:00:00.000Z', 'E001'),
    ]
    const sorted = sortEmployeeRecords(tied, 'name-asc')
    expect(sorted.map((r) => r.profile.employeeCode)).toEqual(['E001', 'E002'])
    expect(tied.map((r) => r.profile.employeeCode)).toEqual(['E002', 'E001'])
  })
})

describe('isEmployeeDirectorySort', () => {
  it('accepts only known options', () => {
    expect(isEmployeeDirectorySort('created-asc')).toBe(true)
    expect(isEmployeeDirectorySort('salary')).toBe(false)
  })
})

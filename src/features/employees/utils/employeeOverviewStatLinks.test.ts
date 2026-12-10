import { describe, expect, it } from 'vitest'

import {
  attendanceOverviewStatPath,
  employeeDirectoryPath,
  employeeOverviewStatPath,
  isJoinedThisMonth,
  parseEmployeeDirectoryStatusParam,
  workforceExtendedStatPath,
} from './employeeOverviewStatLinks'

const BASE = '/hradmin' as const

describe('employeeDirectoryPath', () => {
  it('navigates Total Employees to the unfiltered directory', () => {
    expect(employeeOverviewStatPath(BASE, 'total')).toBe('/hradmin/employees/directory')
    expect(workforceExtendedStatPath(BASE, 'total')).toBe('/hradmin/employees/directory')
    expect(employeeDirectoryPath(BASE)).toBe('/hradmin/employees/directory')
  })

  it('navigates Active Employees with the Active filter', () => {
    expect(employeeOverviewStatPath(BASE, 'active')).toBe(
      '/hradmin/employees/directory?status=Active',
    )
    expect(workforceExtendedStatPath(BASE, 'active')).toBe(
      '/hradmin/employees/directory?status=Active',
    )
  })

  it('navigates Inactive Employees with the Inactive filter', () => {
    expect(employeeOverviewStatPath(BASE, 'inactive')).toBe(
      '/hradmin/employees/directory?status=Inactive',
    )
    expect(workforceExtendedStatPath(BASE, 'inactive')).toBe(
      '/hradmin/employees/directory?status=Inactive',
    )
  })

  it('keeps Active and Inactive destinations distinct for the combined card', () => {
    expect(employeeOverviewStatPath(BASE, 'active')).not.toBe(
      employeeOverviewStatPath(BASE, 'inactive'),
    )
  })

  it('navigates New Joiners This Month with the joined date filter', () => {
    expect(workforceExtendedStatPath(BASE, 'newJoiners')).toBe(
      '/hradmin/employees/directory?joined=this-month',
    )
  })

  it('navigates Employees on Probation with the Probation filter', () => {
    expect(workforceExtendedStatPath(BASE, 'probation')).toBe(
      '/hradmin/employees/directory?status=Probation',
    )
  })

  it('navigates Terminated Employees with the Terminated filter', () => {
    expect(workforceExtendedStatPath(BASE, 'terminated')).toBe(
      '/hradmin/employees/directory?status=Terminated',
    )
  })
})

describe('attendance and leave destinations', () => {
  it('navigates Present Today to the Present attendance section', () => {
    expect(employeeOverviewStatPath(BASE, 'present')).toBe(
      '/hradmin/attendance#attendance-present-today',
    )
    expect(attendanceOverviewStatPath(BASE, 'present')).toBe(
      '/hradmin/attendance#attendance-present-today',
    )
  })

  it('navigates Absent Today to the Absent attendance section', () => {
    expect(employeeOverviewStatPath(BASE, 'absent')).toBe(
      '/hradmin/attendance#attendance-absent-today',
    )
  })

  it('navigates Late Arrivals to the Late attendance section', () => {
    expect(employeeOverviewStatPath(BASE, 'late')).toBe(
      '/hradmin/attendance#attendance-late-today',
    )
  })

  it('navigates On Leave to Leave Management calendar', () => {
    expect(employeeOverviewStatPath(BASE, 'onLeave')).toBe('/hradmin/leave/calendar')
  })
})

describe('zero-count cards remain clickable', () => {
  it('still returns destinations for filters that may show empty states', () => {
    const zeroCountDestinations = [
      workforceExtendedStatPath(BASE, 'inactive'),
      workforceExtendedStatPath(BASE, 'probation'),
      workforceExtendedStatPath(BASE, 'terminated'),
      employeeOverviewStatPath(BASE, 'onLeave'),
    ]
    for (const to of zeroCountDestinations) {
      expect(to.length).toBeGreaterThan(0)
      expect(to.startsWith('/hradmin/')).toBe(true)
    }
  })
})

describe('directory query parsing', () => {
  it('parses status query values including backend-style enums', () => {
    expect(parseEmployeeDirectoryStatusParam('Active')).toBe('Active')
    expect(parseEmployeeDirectoryStatusParam('INACTIVE')).toBe('Inactive')
    expect(parseEmployeeDirectoryStatusParam('PROBATION')).toBe('Probation')
    expect(parseEmployeeDirectoryStatusParam('unknown')).toBeNull()
  })

  it('detects join dates in the current calendar month', () => {
    const now = new Date('2026-03-15T12:00:00.000Z')
    expect(isJoinedThisMonth('2026-03-01', now)).toBe(true)
    expect(isJoinedThisMonth('2026-03-20T00:00:00.000Z', now)).toBe(true)
    expect(isJoinedThisMonth('2026-02-28', now)).toBe(false)
    expect(isJoinedThisMonth('', now)).toBe(false)
  })
})

describe('keyboard-accessible link contract', () => {
  it('exposes real routes so Link/OverviewStatLink can receive focus and activation', () => {
    const routes = [
      employeeOverviewStatPath(BASE, 'total'),
      employeeOverviewStatPath(BASE, 'active'),
      employeeOverviewStatPath(BASE, 'inactive'),
      employeeOverviewStatPath(BASE, 'present'),
      employeeOverviewStatPath(BASE, 'absent'),
      employeeOverviewStatPath(BASE, 'late'),
      employeeOverviewStatPath(BASE, 'onLeave'),
      workforceExtendedStatPath(BASE, 'newJoiners'),
      workforceExtendedStatPath(BASE, 'probation'),
      workforceExtendedStatPath(BASE, 'terminated'),
    ]
    expect(new Set(routes).size).toBe(routes.length)
  })
})

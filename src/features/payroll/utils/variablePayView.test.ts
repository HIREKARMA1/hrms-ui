import { describe, expect, it } from 'vitest'

import type { BonusPreviewRow, VariableEntryDto } from '../types/variablePay'
import {
  bonusFor,
  bonusSelection,
  defaultBonusSelection,
  hoursBetween,
  monthBounds,
  overtimeCsv,
  overtimeEstimate,
  prefillVariable,
} from './variablePayView'

function previewRow(id: string, over: Partial<BonusPreviewRow> = {}): BonusPreviewRow {
  return {
    employeeId: id,
    name: id,
    employeeCode: id,
    departmentId: 'd1',
    department: 'Engineering',
    basic: 20000,
    gross: 40000,
    bonus: 0,
    eligible: true,
    inScope: true,
    ...over,
  }
}

describe('hoursBetween / overtimeEstimate', () => {
  it('counts hours and crosses midnight', () => {
    expect(hoursBetween('18:00', '20:00')).toBe(2)
    expect(hoursBetween('18:00', '19:30')).toBe(1.5)
    expect(hoursBetween('22:00', '01:00')).toBe(3)
  })

  it('rejects invalid or equal times', () => {
    expect(hoursBetween('18:00', '18:00')).toBeNull()
    expect(hoursBetween('25:00', '01:00')).toBeNull()
    expect(hoursBetween('', '01:00')).toBeNull()
  })

  it('estimates at the hourly rate', () => {
    expect(overtimeEstimate(2, 67)).toBe(134)
    expect(overtimeEstimate(null, 67)).toBeNull()
    expect(overtimeEstimate(2, null)).toBeNull()
  })
})

describe('bonus helpers', () => {
  it('matches the server rule', () => {
    expect(bonusFor('FIXED', 5000.5, null, null)).toBe(5000.5)
    expect(bonusFor('PERCENT_BASIC', 10, 20333, 40000)).toBe(2033)
    expect(bonusFor('PERCENT_GROSS', 10, 20000, 40000)).toBe(4000)
    expect(bonusFor('PERCENT_GROSS', 0, 20000, 40000)).toBe(0)
  })

  it('selects eligible in-scope employees and totals them', () => {
    const rows = [
      previewRow('a', { bonus: 1000 }),
      previewRow('b', { bonus: 2000, departmentId: 'd2' }),
      previewRow('c', { eligible: false, basic: null, gross: null }),
    ]
    expect([...defaultBonusSelection(rows, 'ALL', '')]).toEqual(['a', 'b'])
    expect([...defaultBonusSelection(rows, 'DEPARTMENT', 'd2')]).toEqual(['b'])
    expect(defaultBonusSelection(rows, 'PICK', '').size).toBe(0)
    expect(bonusSelection(rows, new Set(['a', 'b', 'c']))).toEqual({ count: 2, total: 3000 })
  })
})

describe('prefillVariable', () => {
  it('uses approved amounts for a new slip', () => {
    expect(prefillVariable(null, { overtime: 720, other: 5000 })).toEqual({
      overtimeAmount: 720,
      otherEarning: 5000,
    })
  })

  it('keeps manual edits and adds newly approved amounts', () => {
    const base = { overtimeAmount: 900, otherEarning: 5000, variableOvertime: 720, variableOther: 5000 }
    expect(prefillVariable(base, { overtime: 1000, other: 6000 })).toEqual({
      overtimeAmount: 1180,
      otherEarning: 6000,
    })
  })

  it('falls back to the revision when no totals are sent', () => {
    expect(prefillVariable({ overtimeAmount: 10, otherEarning: 20 }, undefined)).toEqual({
      overtimeAmount: 10,
      otherEarning: 20,
    })
  })
})

describe('monthBounds / overtimeCsv', () => {
  it('gives the month range', () => {
    expect(monthBounds('2026-02')).toEqual({ min: '2026-02-01', max: '2026-02-28' })
    expect(monthBounds('2026-12')).toEqual({ min: '2026-12-01', max: '2026-12-31' })
  })

  it('quotes cells with commas', () => {
    const row = {
      employeeName: 'Satya, N',
      employeeCode: 'HK1',
      workDate: '2026-12-02',
      fromTime: '18:00',
      toTime: '20:00',
      hours: 2,
      rate: 67,
      amount: 134,
      source: 'EMPLOYEE_REQUEST',
      status: 'PENDING',
      rejectionReason: null,
      description: 'Release',
    } as VariableEntryDto
    const [header, line] = overtimeCsv([row]).split('\n')
    expect(header.startsWith('Employee,Code,Date')).toBe(true)
    expect(line).toBe('"Satya, N",HK1,2026-12-02,18:00,20:00,2,67,134,Employee request,Pending approval,Release')
  })
})

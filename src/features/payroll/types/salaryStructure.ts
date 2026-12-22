/**

 * Salary structure and revision types for the Structures tab.

 * Used by payrollService, structure editor, and revision history UI.

 */



import type { Department } from './payroll'

import type { SalaryComponentId } from '../constants/salaryComponents'



export type StructureComponentValues = Record<SalaryComponentId, number>



export type SalaryStructureFlags = {

  pfApplicable: boolean

  esiApplicable: boolean

  professionalTaxApplicable: boolean

}



/** null fields fall back to company defaults in Payroll Settings. */

export type StructureStatutoryOverrides = {

  pfEmployeeRate: number | null

  pfEmployerRate: number | null

  professionalTaxState: string | null

}



export type SalaryCalcRule = 'FIXED' | 'PERCENT_OF' | 'BALANCING' | 'SLAB'

export type SalaryLineType = 'EARNING' | 'DEDUCTION' | 'EMPLOYER'

export type SalarySlab = { upTo: number | null; amount: number }

/** One component on an employee's salary; `amount` is the value for Fixed lines. */
export type StructureLine = {
  componentId: string
  code: string
  name: string
  type: SalaryLineType
  calcMode: SalaryCalcRule
  percentOfCode: string | null
  percent: number | null
  amount: number
  slabs: SalarySlab[] | null
}

export type StructureTotals = {
  gross: number
  employerContributions: number
  deductions: number
  ctc: number
  inHand: number
}

export type SalaryVersionStatus = 'CURRENT' | 'SCHEDULED' | 'PAST' | 'REPLACED'

export type SalaryStructure = {

  /** Component lines (live API); the fixed `componentValues` below are derived from them. */
  lines?: StructureLine[]
  monthlyCtc?: number
  totals?: StructureTotals
  status?: SalaryVersionStatus
  reason?: string | null
  nextRevision?: { id: string; effectiveFrom: string; monthlyCtc: number } | null

  id: string

  employeeId: string

  employeeCode?: string

  employeeName: string

  department: Department

  componentValues: StructureComponentValues

  flags: SalaryStructureFlags

  statutoryOverrides?: StructureStatutoryOverrides

  /** Pay cycle day configured on the structure (10 or 20). Used when generating slips. */
  defaultPayCycleDay?: 10 | 20

  effectiveFrom: string

  revisionCount: number

}



export type SalaryRevision = {

  id: string

  employeeId: string

  effectiveFrom: string

  previousStructure: StructureComponentValues

  newStructure: StructureComponentValues

  previousGross: number

  newGross: number

  reason: string

  changedBy: string

  changedAt: string

}



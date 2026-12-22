/**
 * Starting points for a new salary. Codes refer to the salary components master;
 * components missing from the master are skipped.
 */

import type { SalaryCalcRule } from '../types/salaryStructure'

export type SalaryTemplateLine = {
  code: string
  calcMode?: SalaryCalcRule
  /** % for PERCENT_OF lines. */
  percent?: number
  /** Share of the monthly CTC used as the starting fixed amount. */
  ctcShare?: number
}

export type SalaryTemplate = {
  id: string
  label: string
  pf: boolean
  esi: boolean
  pt: boolean
  lines: SalaryTemplateLine[]
}

export const SALARY_TEMPLATES: SalaryTemplate[] = [
  {
    id: 'standard_pf',
    label: 'Standard with PF',
    pf: true,
    esi: false,
    pt: true,
    lines: [
      { code: 'BASIC', calcMode: 'FIXED', ctcShare: 0.35 },
      { code: 'HRA', calcMode: 'PERCENT_OF', percent: 40 },
      { code: 'SPECIAL_ALLOWANCE', calcMode: 'BALANCING' },
      { code: 'PF_EMPLOYER', calcMode: 'PERCENT_OF', percent: 12 },
      { code: 'PF_EMPLOYEE', calcMode: 'PERCENT_OF', percent: 12 },
    ],
  },
  {
    id: 'standard_no_pf',
    label: 'Standard without PF',
    pf: false,
    esi: false,
    pt: true,
    lines: [
      { code: 'BASIC', calcMode: 'FIXED', ctcShare: 0.4 },
      { code: 'HRA', calcMode: 'PERCENT_OF', percent: 40 },
      { code: 'SPECIAL_ALLOWANCE', calcMode: 'BALANCING' },
    ],
  },
  {
    id: 'blank',
    label: 'Basic only',
    pf: false,
    esi: false,
    pt: false,
    lines: [{ code: 'BASIC', calcMode: 'FIXED', ctcShare: 1 }],
  },
]

export const SALARY_CALC_RULE_LABELS: Record<SalaryCalcRule, string> = {
  FIXED: 'Fixed amount',
  PERCENT_OF: '% of Basic',
  BALANCING: 'Balancing figure',
  SLAB: 'Slab',
}

export const SALARY_LINE_TYPE_LABELS = {
  EARNING: 'Earning',
  EMPLOYER: 'Employer',
  DEDUCTION: 'Deduction',
} as const

export const SALARY_REVISION_REASONS = [
  'Annual increment',
  'Promotion',
  'Performance increment',
  'Market correction',
  'Correction',
  'Other',
] as const

import { describe, expect, it } from 'vitest'

import type { StructureLine } from '../types/salaryStructure'
import { resolveSalaryLines, reviseStructureLines } from './salaryLineCalc'

function line(
  partial: Partial<StructureLine> & Pick<StructureLine, 'code' | 'type' | 'calcMode'>,
): StructureLine {
  return {
    componentId: partial.code,
    name: partial.code,
    percentOfCode: 'BASIC',
    percent: null,
    amount: 0,
    slabs: null,
    ...partial,
  }
}

const lines: StructureLine[] = [
  line({ code: 'BASIC', type: 'EARNING', calcMode: 'FIXED', amount: 7000 }),
  line({ code: 'HRA', type: 'EARNING', calcMode: 'PERCENT_OF', percent: 40 }),
  line({ code: 'SPECIAL_ALLOWANCE', type: 'EARNING', calcMode: 'BALANCING' }),
  line({ code: 'PF_EMPLOYER', type: 'EMPLOYER', calcMode: 'PERCENT_OF', percent: 12 }),
  line({ code: 'PF_EMPLOYEE', type: 'DEDUCTION', calcMode: 'PERCENT_OF', percent: 12 }),
]
const flags = { pfApplicable: true, esiApplicable: false, professionalTaxApplicable: true }

describe('resolveSalaryLines', () => {
  it('matches the reference ₹20,000 structure', () => {
    const result = resolveSalaryLines(20000, lines, flags)
    expect(result.error).toBeNull()
    expect(result.lines.find((l) => l.code === 'SPECIAL_ALLOWANCE')?.monthly).toBe(9360)
    expect(result.totals).toMatchObject({ gross: 19160, ctc: 20000, inHand: 18320 })
  })

  it('flags a CTC that is too low', () => {
    expect(resolveSalaryLines(9000, lines, flags).error).toMatch(/too low/)
  })

  it('revises by 10% to the reference ₹22,000 structure', () => {
    const result = resolveSalaryLines(22000, reviseStructureLines(lines, 20000, 22000), flags)
    expect(result.totals).toMatchObject({ gross: 21076, ctc: 22000, inHand: 20152 })
  })
})

/**
 * Converts salary versions from the API into the structure model and back into save bodies.
 */

import type {
  SalaryComponentDto,
  StructureSaveBody,
  StructureVersionDto,
} from '../api/payrollApi'
import { SALARY_TEMPLATES } from '../constants/salaryTemplates'
import type { Department } from '../types/payroll'
import type {
  SalaryStructure,
  SalaryStructureFlags,
  StructureComponentValues,
  StructureLine,
} from '../types/salaryStructure'
import { mapApiComponentCode } from './salaryComponentCodeMap'
import { resolveSalaryLines } from './salaryLineCalc'

export function lineFromComponent(component: SalaryComponentDto): StructureLine {
  return {
    componentId: component.id,
    code: component.code,
    name: component.name,
    type: component.type,
    calcMode: component.calcMode,
    percentOfCode: component.percentOfCode ?? 'BASIC',
    percent: component.calcMode === 'PERCENT_OF' ? Number(component.defaultPercent ?? 0) : null,
    amount: 0,
    slabs: component.slabs ?? null,
  }
}

/** Fills the five legacy keys used by the payroll, bonus and settlement tabs. */
export function componentValuesFromLines(
  lines: Array<StructureLine & { monthly: number }>,
): StructureComponentValues {
  const values: StructureComponentValues = { basic: 0, hra: 0, conveyance: 0, special: 0, other: 0 }
  for (const line of lines) {
    if (line.type !== 'EARNING') continue
    const key = mapApiComponentCode(line.code) ?? 'other'
    values[key] += line.monthly
  }
  return values
}

export function mapVersionToStructure(
  dto: StructureVersionDto,
  department: Department = 'Engineering',
): SalaryStructure {
  const lines: StructureLine[] = dto.lines.map((l) => ({
    componentId: l.componentId,
    code: l.code,
    name: l.name,
    type: l.type,
    calcMode: l.calcMode,
    percentOfCode: l.percentOfCode,
    percent: l.percent,
    amount: Number(l.amount ?? 0),
    slabs: l.slabs ?? null,
  }))
  const employee = dto.employee
  return {
    id: dto.id,
    employeeId: dto.employeeId,
    employeeCode: employee?.employeeCode ?? '',
    employeeName:
      `${employee?.firstName ?? ''} ${employee?.lastName ?? ''}`.trim() || employee?.employeeCode || '',
    department,
    lines,
    monthlyCtc: Number(dto.monthlyCtc ?? dto.totals?.ctc ?? 0),
    totals: dto.totals,
    status: dto.status,
    reason: dto.reason,
    nextRevision: dto.nextRevision ?? null,
    componentValues: componentValuesFromLines(
      dto.lines.map((l, i) => ({ ...lines[i], monthly: Number(l.monthly ?? 0) })),
    ),
    flags: {
      pfApplicable: dto.pfApplicable,
      esiApplicable: dto.esiApplicable,
      professionalTaxApplicable: dto.ptApplicable,
    },
    defaultPayCycleDay: dto.defaultPayCycleDay === 10 ? 10 : 20,
    effectiveFrom: String(dto.effectiveFrom ?? '').slice(0, 10),
    revisionCount: dto.versionCount ?? 1,
  }
}

/** Template lines resolved against the active component master. */
export function templateDraft(
  templateId: string,
  catalog: SalaryComponentDto[],
  monthlyCtc: number,
): { lines: StructureLine[]; flags: SalaryStructureFlags } {
  const template = SALARY_TEMPLATES.find((t) => t.id === templateId) ?? SALARY_TEMPLATES[0]
  const byCode = new Map(catalog.filter((c) => c.isActive).map((c) => [c.code.toUpperCase(), c]))
  const lines: StructureLine[] = []
  for (const row of template.lines) {
    const component = byCode.get(row.code)
    if (!component) continue
    const base = lineFromComponent(component)
    const calcMode = row.calcMode ?? base.calcMode
    lines.push({
      ...base,
      calcMode,
      percent: calcMode === 'PERCENT_OF' ? (row.percent ?? base.percent ?? 0) : null,
      amount: calcMode === 'FIXED' ? Math.round(monthlyCtc * (row.ctcShare ?? 0)) : 0,
    })
  }
  return {
    lines,
    flags: {
      pfApplicable: template.pf,
      esiApplicable: template.esi,
      professionalTaxApplicable: template.pt,
    },
  }
}

export function structureSaveBody(input: {
  monthlyCtc: number
  effectiveFrom: string
  flags: SalaryStructureFlags
  lines: StructureLine[]
  defaultPayCycleDay?: 10 | 20
  reason?: string | null
  notes?: string | null
}): StructureSaveBody {
  return {
    effectiveFrom: input.effectiveFrom,
    monthlyCtc: input.monthlyCtc,
    pfApplicable: input.flags.pfApplicable,
    esiApplicable: input.flags.esiApplicable,
    ptApplicable: input.flags.professionalTaxApplicable,
    defaultPayCycleDay: input.defaultPayCycleDay ?? 20,
    reason: input.reason ?? null,
    notes: input.notes ?? null,
    lines: input.lines.map((l) => ({
      componentId: l.componentId,
      calcMode: l.calcMode,
      amount: l.calcMode === 'FIXED' ? l.amount : 0,
      percent: l.calcMode === 'PERCENT_OF' ? l.percent : null,
    })),
  }
}

/** Totals for a structure loaded without the live API (mock data). */
export function structureTotals(structure: SalaryStructure) {
  if (structure.totals) return structure.totals
  if (structure.lines?.length) {
    return resolveSalaryLines(structure.monthlyCtc ?? 0, structure.lines, structure.flags).totals
  }
  return null
}

/**
 * Map FE structure keys <-> backend salary component catalog codes.
 */
import type { SalaryComponentId } from '../constants/salaryComponents'
import type { SalaryComponentDto } from '../api/payrollApi'

const FE_TO_API: Record<SalaryComponentId, string[]> = {
  basic: ['BASIC'],
  hra: ['HRA'],
  conveyance: ['CONVEYANCE'],
  special: ['SPECIAL_ALLOWANCE', 'SPECIAL'],
  other: ['OTHER_ALLOWANCE', 'OTHER'],
}

export function mapApiComponentCode(code: string | undefined): SalaryComponentId | null {
  if (!code) return null
  const normalized = code.trim().toUpperCase()
  for (const [feKey, codes] of Object.entries(FE_TO_API) as Array<[SalaryComponentId, string[]]>) {
    if (codes.includes(normalized)) return feKey
  }
  return null
}

/** Build upsert lines from FE componentValues using catalog components. */
export function buildStructureLines(
  componentValues: Record<SalaryComponentId, number>,
  catalog: SalaryComponentDto[],
): Array<{ componentId: string; amount: number }> {
  const byCode = new Map(catalog.map((c) => [c.code.toUpperCase(), c]))
  const lines: Array<{ componentId: string; amount: number }> = []
  for (const [feKey, codes] of Object.entries(FE_TO_API) as Array<[SalaryComponentId, string[]]>) {
    const amount = Number(componentValues[feKey] ?? 0)
    if (amount <= 0 && feKey === 'other') continue
    let match: SalaryComponentDto | undefined
    for (const code of codes) {
      match = byCode.get(code)
      if (match) break
    }
    if (!match) continue
    lines.push({ componentId: match.id, amount })
  }
  return lines
}

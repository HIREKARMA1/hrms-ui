/**
 * Live salary maths for the structure dialogs (mirrors hrms-server salary-structure-calc).
 * Gross = earnings · CTC = Gross + employer contributions · In-hand = Gross − deductions.
 */

import type {
  SalaryStructureFlags,
  SalarySlab,
  StructureLine,
  StructureTotals,
} from '../types/salaryStructure'

export type ResolvedLine = StructureLine & { monthly: number }

export type SalaryCalcResult = {
  lines: ResolvedLine[]
  totals: StructureTotals
  /** Set when the structure cannot be saved as is. */
  error: string | null
}

function round2(n: number) {
  return Math.round((n + Number.EPSILON) * 100) / 100
}

export function isStatutoryOff(code: string, flags: SalaryStructureFlags): boolean {
  const c = code.toUpperCase()
  if (!flags.pfApplicable && (c.startsWith('PF_') || c.startsWith('EPF'))) return true
  if (!flags.esiApplicable && c.startsWith('ESI')) return true
  if (!flags.professionalTaxApplicable && c === 'PT') return true
  return false
}

export function slabAmount(slabs: SalarySlab[] | null, gross: number): number {
  if (!slabs?.length) return 0
  const sorted = [...slabs].sort((a, b) => (a.upTo ?? Infinity) - (b.upTo ?? Infinity))
  const hit = sorted.find((s) => s.upTo == null || gross <= s.upTo)
  return hit ? hit.amount : 0
}

export function resolveSalaryLines(
  monthlyCtc: number,
  lines: StructureLine[],
  flags: SalaryStructureFlags,
): SalaryCalcResult {
  let error: string | null = null
  const balancing = lines.filter((l) => l.calcMode === 'BALANCING')
  if (balancing.length > 1) error = 'Only one component can be the balancing figure'
  else if (balancing.some((l) => l.type !== 'EARNING')) {
    error = 'The balancing figure must be an earning'
  }

  const monthly = new Map<string, number>()
  for (const line of lines) {
    if (isStatutoryOff(line.code, flags)) monthly.set(line.code, 0)
    else if (line.calcMode === 'FIXED') monthly.set(line.code, round2(line.amount))
  }

  const pending = lines.filter((l) => l.calcMode === 'PERCENT_OF' && !monthly.has(l.code))
  for (let pass = 0; pass < lines.length && pending.length; pass += 1) {
    for (let i = pending.length - 1; i >= 0; i -= 1) {
      const line = pending[i]
      const baseCode = (line.percentOfCode ?? 'BASIC').toUpperCase()
      if (!monthly.has(baseCode) && lines.some((l) => l.code.toUpperCase() === baseCode)) continue
      monthly.set(line.code, round2(((monthly.get(baseCode) ?? 0) * (line.percent ?? 0)) / 100))
      pending.splice(i, 1)
    }
  }
  for (const line of pending) monthly.set(line.code, 0)

  const sumOf = (type: StructureLine['type'], skip?: string) =>
    lines
      .filter((l) => l.type === type && l.code !== skip && l.calcMode !== 'SLAB')
      .reduce((s, l) => s + (monthly.get(l.code) ?? 0), 0)

  const balancer = balancing[0]
  if (balancer) {
    const left = round2(monthlyCtc - sumOf('EARNING', balancer.code) - sumOf('EMPLOYER'))
    if (!(monthlyCtc > 0)) error = error ?? 'Enter the monthly CTC'
    else if (left < 0) {
      error =
        error ??
        `CTC is ₹${round2(-left).toLocaleString('en-IN')} too low for these components`
    }
    monthly.set(balancer.code, Math.max(0, left))
  }

  const grossBeforeSlabs = round2(sumOf('EARNING'))
  for (const line of lines) {
    if (line.calcMode !== 'SLAB') continue
    monthly.set(
      line.code,
      isStatutoryOff(line.code, flags) ? 0 : round2(slabAmount(line.slabs, grossBeforeSlabs)),
    )
  }

  const resolved = lines.map((l) => ({ ...l, monthly: monthly.get(l.code) ?? 0 }))
  const total = (type: StructureLine['type']) =>
    round2(resolved.filter((l) => l.type === type).reduce((s, l) => s + l.monthly, 0))
  const gross = total('EARNING')
  const employerContributions = total('EMPLOYER')
  const deductions = total('DEDUCTION')
  if (!error && gross <= 0) error = 'Gross salary must be more than zero'
  return {
    lines: resolved,
    totals: {
      gross,
      employerContributions,
      deductions,
      ctc: round2(gross + employerContributions),
      inHand: round2(gross - deductions),
    },
    error,
  }
}

/** Fixed amounts scale with the CTC; % and balancing lines recalculate on their own. */
export function reviseStructureLines(
  lines: StructureLine[],
  currentCtc: number,
  nextCtc: number,
): StructureLine[] {
  const ratio = currentCtc > 0 ? nextCtc / currentCtc : 1
  return lines.map((l) =>
    l.calcMode === 'FIXED' ? { ...l, amount: Math.round(l.amount * ratio) } : { ...l },
  )
}

export function hasBalancingLine(lines: StructureLine[]) {
  return lines.some((l) => l.calcMode === 'BALANCING')
}

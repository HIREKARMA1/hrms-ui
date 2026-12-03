/**
 * Persist a salary structure via payroll upsert API (component catalog mapping).
 */
import { PAYROLL_API_SWAGGER_BLOCKED, PAYROLL_API_SWAGGER_PENDING } from '../constants/payrollSwaggerPending'
import type { SalaryComponentDto } from '../api/payrollApi'
import { awaitPayrollInitiate, payrollMutationUnwrap } from '../utils/dispatchPayrollInitiate'
import type { SalaryStructure } from '../types/salaryStructure'
import { buildStructureLines, mapApiComponentCode } from '../utils/salaryComponentCodeMap'

function mapSavedStructure(row: Record<string, unknown>, fallback: SalaryStructure): SalaryStructure {
  const employee = row.employee as
    | { id?: string; firstName?: string; lastName?: string; employeeCode?: string }
    | undefined
  const lines = (row.lines as Array<Record<string, unknown>> | undefined) ?? []
  const componentValues = { ...fallback.componentValues }
  for (const line of lines) {
    const component = line.component as { code?: string } | undefined
    const key = mapApiComponentCode(component?.code)
    if (key) componentValues[key] = Number(line.amount ?? 0)
  }
  return {
    id: String(row.id ?? fallback.id),
    employeeId: String(row.employeeId ?? fallback.employeeId),
    employeeCode: String(employee?.employeeCode ?? fallback.employeeCode ?? ''),
    employeeName:
      `${employee?.firstName ?? ''} ${employee?.lastName ?? ''}`.trim() || fallback.employeeName,
    department: fallback.department,
    componentValues,
    flags: {
      pfApplicable: Boolean(row.pfApplicable ?? fallback.flags.pfApplicable),
      esiApplicable: Boolean(row.esiApplicable ?? fallback.flags.esiApplicable),
      professionalTaxApplicable: Boolean(
        row.ptApplicable ?? fallback.flags.professionalTaxApplicable,
      ),
    },
    statutoryOverrides: fallback.statutoryOverrides,
    defaultPayCycleDay:
      row.defaultPayCycleDay === 10 || row.defaultPayCycleDay === 20
        ? row.defaultPayCycleDay
        : fallback.defaultPayCycleDay ?? 20,
    effectiveFrom: String(row.effectiveFrom ?? fallback.effectiveFrom).slice(0, 10),
    revisionCount: fallback.revisionCount + 1,
  }
}

export async function saveSalaryStructureLive(
  structure: SalaryStructure,
  reason: string,
): Promise<SalaryStructure> {
  if (PAYROLL_API_SWAGGER_BLOCKED) {
    throw new Error(PAYROLL_API_SWAGGER_PENDING)
  }
  const componentsResult = await awaitPayrollInitiate('listSalaryComponents', {
    activeOnly: true,
  })
  if (!componentsResult.data?.items?.length) {
    throw new Error('Salary component catalog unavailable')
  }
  const catalog = componentsResult.data.items as SalaryComponentDto[]
  const lines = buildStructureLines(structure.componentValues, catalog)
  if (!lines.length) {
    throw new Error('Add at least one component amount before saving')
  }

  const saved = (await payrollMutationUnwrap('upsertSalaryStructure', {
    employeeId: structure.employeeId,
    effectiveFrom: structure.effectiveFrom.slice(0, 10),
    pfApplicable: structure.flags.pfApplicable,
    esiApplicable: structure.flags.esiApplicable,
    ptApplicable: structure.flags.professionalTaxApplicable,
    defaultPayCycleDay: structure.defaultPayCycleDay ?? 20,
    lines,
    revisionNote: reason,
  })) as Record<string, unknown>
  return mapSavedStructure(saved ?? {}, structure)
}

export async function fetchRevisionsLive(structureId: string, employeeId: string) {
  if (PAYROLL_API_SWAGGER_BLOCKED) return []
  if (!structureId || structureId.startsWith('new-')) {
    return []
  }
  const result = await awaitPayrollInitiate('getSalaryStructure', structureId)
  if (!result.data) return []
  const revisions = (result.data.revisions as Array<Record<string, unknown>> | undefined) ?? []
  return revisions.map((rev, index) => {
    const snapshot = (rev.snapshot as Record<string, unknown> | undefined) ?? {}
    const snapLines = (snapshot.lines as Array<Record<string, unknown>> | undefined) ?? []
    const componentValues = {
      basic: 0,
      hra: 0,
      conveyance: 0,
      special: 0,
      other: 0,
    }
    for (const line of snapLines) {
      const key = mapApiComponentCode(String(line.code ?? ''))
      if (key) componentValues[key] = Number(line.amount ?? 0)
    }
    const gross = Object.values(componentValues).reduce((s, n) => s + n, 0)
    return {
      id: String(rev.id ?? `rev-${index}`),
      employeeId,
      effectiveFrom: String(rev.effectiveFrom ?? '').slice(0, 10),
      previousStructure: componentValues,
      newStructure: componentValues,
      previousGross: gross,
      newGross: gross,
      reason: String(rev.note ?? 'Revision'),
      changedBy: 'System',
      changedAt: String(rev.createdAt ?? '').slice(0, 10),
    }
  })
}

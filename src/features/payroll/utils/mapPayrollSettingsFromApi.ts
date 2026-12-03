import type { PayrollSettings } from '../types/payrollSettings'
import { neutralPayrollSettings } from './neutralPayrollSettings'

function asNumber(value: unknown, fallback: number): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}

function asBool(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback
}

/**
 * Best-effort map when GET /payroll/settings returns a backend DTO.
 * Returns null when the payload is not recognizable.
 */
export function mapPayrollSettingsFromApi(raw: unknown): PayrollSettings | null {
  if (!raw || typeof raw !== 'object') return null
  const row = raw as Record<string, unknown>

  const hasPolicySignal =
    'pfEnabled' in row ||
    'payDayOfMonth' in row ||
    'lossOfPayBasis' in row ||
    'salaryComponents' in row ||
    'pfEmployeeRate' in row

  if (!hasPolicySignal) return null

  const base = neutralPayrollSettings

  return {
    ...base,
    pfEnabled: asBool(row.pfEnabled, base.pfEnabled),
    pfEmployeeRate: asNumber(row.pfEmployeeRate, base.pfEmployeeRate),
    pfEmployerRate: asNumber(row.pfEmployerRate, base.pfEmployerRate),
    pfApplyCeiling: asBool(row.pfApplyCeiling, base.pfApplyCeiling),
    pfWageCeiling: asNumber(row.pfWageCeiling, base.pfWageCeiling),
    esiEnabled: asBool(row.esiEnabled, base.esiEnabled),
    esiGrossLimit: asNumber(row.esiGrossLimit, base.esiGrossLimit),
    esiEmployeeRate: asNumber(row.esiEmployeeRate, base.esiEmployeeRate),
    esiEmployerRate: asNumber(row.esiEmployerRate, base.esiEmployerRate),
    professionalTaxEnabled: asBool(row.professionalTaxEnabled, base.professionalTaxEnabled),
    professionalTaxState: typeof row.professionalTaxState === 'string' ? row.professionalTaxState : base.professionalTaxState,
    payDayOfMonth: asNumber(row.payDayOfMonth, base.payDayOfMonth),
    workingDaysPerMonth: asNumber(row.workingDaysPerMonth, base.workingDaysPerMonth),
    lossOfPayBasis:
      row.lossOfPayBasis === 'calendar_days' ||
      row.lossOfPayBasis === 'fixed_30' ||
      row.lossOfPayBasis === 'working_days'
        ? row.lossOfPayBasis
        : base.lossOfPayBasis,
  }
}
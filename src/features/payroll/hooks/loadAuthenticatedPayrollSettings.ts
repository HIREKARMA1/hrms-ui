/**
 * Signed-in payroll settings: optional GET /payroll/settings + component catalog (no mock store).
 */

import type { SalaryComponentDto } from '../api/payrollApi'
import { awaitPayrollInitiate } from '../utils/dispatchPayrollInitiate'
import type { PayrollSettings, SalaryComponentSetting } from '../types/payrollSettings'
import {
  PAYROLL_API_SWAGGER_BLOCKED,
  PAYROLL_SETTINGS_SWAGGER_PENDING,
} from '../constants/payrollSwaggerPending'
import { mapApiComponentCode } from '../utils/salaryComponentCodeMap'
import { neutralPayrollSettings } from '../utils/neutralPayrollSettings'
import { HR_ADMIN_PAYROLL_POLICY_NOTICE } from '../utils/payrollWorkspacePolicy'

export type PayrollSettingsLoadResult = {
  settings: PayrollSettings
  settingsReadOnly: boolean
  settingsNotice: string | null
  settingsFromApi: boolean
}

function mapCatalogRow(dto: SalaryComponentDto): SalaryComponentSetting | null {
  const id = mapApiComponentCode(dto.code)
  if (!id) return null
  const calc =
    dto.calcMode === 'PERCENT_OF' ? ('percent_of_basic' as const) : ('fixed' as const)
  const defaultValue =
    calc === 'percent_of_basic'
      ? Number(dto.defaultPercent ?? 0)
      : Number(dto.defaultPercent ?? 0)
  return {
    id,
    label: dto.name || dto.code,
    calculationType: calc,
    defaultValue: Number.isFinite(defaultValue) ? defaultValue : 0,
    includedInPfWages: Boolean(dto.isPfWage),
    includedInEsiWages: Boolean(dto.isEsiWage),
    lockedFixed: id === 'basic',
  }
}

export async function loadAuthenticatedPayrollSettings(options?: {
  allowCompanySettingsWrite?: boolean
}): Promise<PayrollSettingsLoadResult> {
  const allowWrite = options?.allowCompanySettingsWrite ?? false
  const readOnlyNotice = allowWrite ? null : HR_ADMIN_PAYROLL_POLICY_NOTICE
  const base: PayrollSettings = {
    ...neutralPayrollSettings,
    salaryComponents: [],
  }

  let catalogItems: SalaryComponentDto[] = []
  if (!PAYROLL_API_SWAGGER_BLOCKED) {
    const componentsResult = await awaitPayrollInitiate('listSalaryComponents', {
      activeOnly: true,
    })
    catalogItems = componentsResult.data?.items
      ? (componentsResult.data.items as SalaryComponentDto[])
      : []
  }

  const components = catalogItems
    .map(mapCatalogRow)
    .filter((row): row is SalaryComponentSetting => row != null)

  if (components.length > 0) {
    return {
      settings: { ...base, salaryComponents: components },
      settingsReadOnly: true,
      settingsNotice:
        readOnlyNotice ?? PAYROLL_SETTINGS_SWAGGER_PENDING,
      settingsFromApi: false,
    }
  }

  return {
    settings: base,
    settingsReadOnly: true,
    settingsNotice:
      readOnlyNotice ?? PAYROLL_SETTINGS_SWAGGER_PENDING,
    settingsFromApi: false,
  }
}
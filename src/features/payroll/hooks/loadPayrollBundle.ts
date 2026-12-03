/**
 * Fetches employees, settings, structures, and variable pay for the provider.
 * When authenticated, uses live APIs only (empty on failure — no silent mock roster).
 */

import { store } from '@/app/store'
import { employeesApi } from '@/features/employees/api/employeesApi'
import type { EmployeeRecord } from '@/features/employees/api/employeeMappers'

import { awaitPayrollInitiate } from '../utils/dispatchPayrollInitiate'
import type { FinalSettlement } from '../types/finalSettlement'
import type { Department, PayrollEmployee } from '../types/payroll'
import type { SalaryStructure } from '../types/salaryStructure'
import type { BonusRun, IncentiveEntry, OvertimeEntry } from '../types/variablePay'
import { mapApiComponentCode } from '../utils/salaryComponentCodeMap'
import { PAYROLL_API_SWAGGER_BLOCKED } from '../constants/payrollSwaggerPending'
import { payrollCompanySettingsWritable } from '../utils/payrollWorkspacePolicy'
import { loadAuthenticatedPayrollSettings } from './loadAuthenticatedPayrollSettings'
import {
  fetchBonusRuns,
  fetchFinalSettlements,
  fetchIncentiveEntries,
  fetchOvertimeEntries,
  fetchPayrollEmployees,
  getSalaryStructures,
  getSettings,
} from '../services/payrollService'

const DEPARTMENTS: Department[] = [
  'Engineering',
  'Product',
  'HR',
  'Finance',
  'Sales & Marketing',
]

function asDepartment(value: string | undefined): Department {
  if (value && (DEPARTMENTS as string[]).includes(value)) return value as Department
  return 'Engineering'
}

function mapVariableStatus(status: string): OvertimeEntry['status'] {
  if (status === 'APPROVED') return 'Approved'
  if (status === 'REJECTED') return 'Rejected'
  return 'Pending approval'
}

function periodToMonth(value: unknown): string {
  return String(value ?? '').slice(0, 7)
}

async function loadEmployeesFromApi(): Promise<PayrollEmployee[] | null> {
  try {
    const result = await store.dispatch(
      employeesApi.endpoints.listEmployees.initiate({ skip: 0, take: 200 }),
    )
    if (!('data' in result) || !result.data) return null
    return result.data.items.map((row: EmployeeRecord) => ({
      id: row.server.id,
      employeeCode: row.server.employeeCode || row.profile.employeeCode || row.server.id,
      name: `${row.profile.firstName} ${row.profile.lastName}`.trim(),
      department: asDepartment(row.profile.department || undefined),
      structureId: '',
      incomeTax: 0,
      unpaidLeaveDays: 0,
      loanRecovery: 0,
      status: 'Pending' as const,
      joiningDate: row.profile.dateOfJoining || '',
    }))
  } catch {
    return null
  }
}

async function loadStructuresFromApi(): Promise<SalaryStructure[] | null> {
  if (PAYROLL_API_SWAGGER_BLOCKED) return []
  try {
    const result = await awaitPayrollInitiate('listSalaryStructures')
    if (!result.data?.items) return null
    const items = result.data.items as Array<Record<string, unknown>>
    return items.map((row) => {
      const employee = row.employee as
        | { id?: string; firstName?: string; lastName?: string; employeeCode?: string }
        | undefined
      const lines = (row.lines as Array<Record<string, unknown>> | undefined) ?? []
      const componentValues: SalaryStructure['componentValues'] = {
        basic: 0,
        hra: 0,
        conveyance: 0,
        special: 0,
        other: 0,
      }
      for (const line of lines) {
        const component = line.component as { code?: string } | undefined
        const key = mapApiComponentCode(component?.code)
        if (key) componentValues[key] = Number(line.amount ?? 0)
      }
      return {
        id: String(row.id),
        employeeId: String(row.employeeId ?? employee?.id ?? ''),
        employeeCode: String(employee?.employeeCode ?? ''),
        employeeName:
          `${employee?.firstName ?? ''} ${employee?.lastName ?? ''}`.trim() ||
          String(employee?.employeeCode ?? ''),
        department: 'Engineering' as Department,
        componentValues,
        flags: {
          pfApplicable: Boolean(row.pfApplicable ?? true),
          esiApplicable: Boolean(row.esiApplicable ?? true),
          professionalTaxApplicable: Boolean(row.ptApplicable ?? true),
        },
        defaultPayCycleDay:
          row.defaultPayCycleDay === 10 || row.defaultPayCycleDay === 20
            ? (row.defaultPayCycleDay as 10 | 20)
            : 20,
        effectiveFrom: String(row.effectiveFrom ?? '').slice(0, 10),
        revisionCount: Number(row.revisionCount ?? 1) || 1,
      } satisfies SalaryStructure
    })
  } catch {
    return null
  }
}

async function loadVariableFromApi(): Promise<{
  overtime: OvertimeEntry[]
  incentives: IncentiveEntry[]
  bonusRuns: BonusRun[]
} | null> {
  if (PAYROLL_API_SWAGGER_BLOCKED) {
    return { overtime: [], incentives: [], bonusRuns: [] }
  }
  try {
    const result = await awaitPayrollInitiate('listPayrollVariable', { limit: 200 })
    if (!result.data?.items) return null
    const items = result.data.items as Array<Record<string, unknown>>
    const overtime: OvertimeEntry[] = []
    const incentives: IncentiveEntry[] = []
    const bonusRuns: BonusRun[] = []
    for (const row of items) {
      const type = String(row.type ?? '')
      const id = String(row.id)
      const employeeId = String(row.employeeId ?? '')
      const amount = Number(row.amount ?? 0)
      const status = mapVariableStatus(String(row.status ?? 'DRAFT'))
      const payrollMonth = periodToMonth(row.periodMonth)
      if (type === 'OVERTIME') {
        overtime.push({
          id,
          employeeId,
          payrollMonth,
          hours: Number(row.hours ?? 0),
          ratePerHour: Number(row.rate ?? 0),
          amount,
          source: 'Manual',
          note: row.description ? String(row.description) : undefined,
          status,
        })
      } else if (type === 'INCENTIVE') {
        incentives.push({
          id,
          employeeId,
          payrollMonth,
          incentiveType: 'Other',
          amount,
          note: row.description ? String(row.description) : undefined,
          status,
        })
      } else if (type === 'BONUS') {
        bonusRuns.push({
          id,
          bonusType: 'Other',
          periodLabel: payrollMonth,
          payoutMonth: payrollMonth,
          status: status === 'Approved' ? 'Approved' : status === 'Rejected' ? 'Draft' : 'Draft',
          lines: [{ employeeId, included: true, amount }],
          createdAt: String(row.createdAt ?? new Date().toISOString()).slice(0, 10),
        })
      }
    }
    return { overtime, incentives, bonusRuns }
  } catch {
    return null
  }
}

async function loadSettlementsFromApi(): Promise<FinalSettlement[] | null> {
  if (PAYROLL_API_SWAGGER_BLOCKED) return []
  try {
    const result = await awaitPayrollInitiate('listFinalSettlements')
    if (!result.data?.items) return null
    return (result.data.items as Array<Record<string, unknown>>).map((row) => {
      const components = Array.isArray(row.components)
        ? (row.components as Array<{ code?: string; label?: string; amount?: number }>)
        : []
      const earningsLines = components
        .filter((c) => Number(c.amount ?? 0) >= 0)
        .map((c, index) => ({
          id: `earn-${index}`,
          label: c.label || c.code || 'Component',
          amount: Number(c.amount ?? 0),
        }))
      const statusRaw = String(row.status ?? 'DRAFT')
      const statusMap: Record<string, FinalSettlement['status']> = {
        DRAFT: 'Draft',
        CALCULATED: 'Pending approval',
        LOCKED: 'Approved',
        PAID: 'Paid',
      }
      return {
        id: String(row.id),
        employeeId: String(row.employeeId),
        resignationDate: String(row.lastWorkingDay ?? '').slice(0, 10),
        lastWorkingDay: String(row.lastWorkingDay ?? '').slice(0, 10),
        noticePeriodDaysRequired: 0,
        noticeDaysServed: 0,
        status: statusMap[statusRaw] ?? 'Draft',
        earningsLines,
        deductionLines: [],
        tds: 0,
        totalEarnings: earningsLines.reduce((s, l) => s + l.amount, 0),
        totalDeductions: 0,
        netPayable: Number(row.netPayable ?? 0),
        timeline: [],
      } satisfies FinalSettlement
    })
  } catch {
    return null
  }
}

export async function loadPayrollBundle(pathname = '/') {
  const token = store.getState().auth.accessToken
  const allowCompanySettingsWrite = payrollCompanySettingsWritable(pathname)

  // Authenticated sessions never fall back to the in-browser payroll mock roster.
  if (token) {
    const [settingsResult, apiEmployees, apiStructures, apiVariable, apiSettlements] =
      await Promise.all([
        loadAuthenticatedPayrollSettings({ allowCompanySettingsWrite }),
        loadEmployeesFromApi(),
        loadStructuresFromApi(),
        loadVariableFromApi(),
        loadSettlementsFromApi(),
      ])

    const errors: string[] = []
    if (apiEmployees == null) errors.push('employees')
    if (apiStructures == null) errors.push('structures')

    const structures = apiStructures ?? []
    const structureByEmployee = new Map(structures.map((s) => [s.employeeId, s.id]))
    const employees = (apiEmployees ?? []).map((employee) => ({
      ...employee,
      structureId: structureByEmployee.get(employee.id) ?? '',
    }))

    return {
      employees,
      settings: settingsResult.settings,
      settingsReadOnly: settingsResult.settingsReadOnly,
      settingsNotice: settingsResult.settingsNotice,
      settingsFromApi: settingsResult.settingsFromApi,
      structures,
      overtime: apiVariable?.overtime ?? [],
      incentives: apiVariable?.incentives ?? [],
      bonusRuns: apiVariable?.bonusRuns ?? [],
      settlements: apiSettlements ?? [],
      apiError:
        errors.length > 0
          ? `Could not load ${errors.join(' and ')} from the server. Showing empty lists.`
          : null,
    }
  }

  const settings = await getSettings()

  const [employees, structures, overtime, incentives, bonusRuns, settlements] = await Promise.all([
    fetchPayrollEmployees(),
    getSalaryStructures(),
    fetchOvertimeEntries(),
    fetchIncentiveEntries(),
    fetchBonusRuns(),
    fetchFinalSettlements(),
  ])

  return {
    employees,
    settings,
    settingsReadOnly: false,
    settingsNotice: null,
    settingsFromApi: false,
    structures,
    overtime,
    incentives,
    bonusRuns,
    settlements,
    apiError: null,
  }
}

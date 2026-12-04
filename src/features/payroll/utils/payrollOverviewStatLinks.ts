import type { PayrollPageTabId } from '../hooks/usePayrollPageTabs'

import { payrollPathForTab } from './payrollSectionRoutes'

export type PayrollSummaryStatKey = 'employees' | 'gross' | 'deductions' | 'net'

export function payrollSummaryStatPath(
  base: string,
  key: PayrollSummaryStatKey,
): string {
  switch (key) {
    case 'employees':
      return payrollPathForTab('Employee Payroll', base)
    case 'gross':
    case 'deductions':
    case 'net':
      return payrollPathForTab('Employee Payroll', base)
    default:
      return payrollPathForTab('Employee Payroll', base)
  }
}

const DASH_STAT_TAB: Record<string, PayrollPageTabId> = {
  'Missing structures': 'Salary Structures',
  'Salary pending': 'Employee Payroll',
  'Salary sent': 'Employee Payroll',
  'EPF pending': 'Employee Payroll',
  'ESI pending': 'Employee Payroll',
  'Variable awaiting approval': 'Variable Pay',
}

export function payrollDashStatPath(base: string, label: string): string | undefined {
  const tab = DASH_STAT_TAB[label]
  if (!tab) return undefined
  return payrollPathForTab(tab, base)
}
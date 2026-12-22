/**
 * Payroll section ids by role (sidebar + URL).
 * Admin payroll: SUPER_ADMIN + HR_ADMIN only. Manager has no admin payroll tabs.
 */

import {
  isEmployeeExperience,
  isHrAdminExperience,
  isSuperAdminExperience,
  type UserRole,
} from '@/features/leave/constants/userRoles'

export const HR_PAYROLL_TABS = [
  'Overview',
  'Employee Payroll',
  'Salary Structures',
  'Variable Pay',
  'Final Settlement',
  'Invoices',
  'Invoice History',
] as const

/** Hidden until GET/PATCH /payroll/settings is in Swagger. */
export const SUPER_ADMIN_ONLY_PAYROLL_TABS = [] as const

export type SuperAdminOnlyPayrollTabId = 'Settings'

export const EMPLOYEE_PAYROLL_TABS = ['My Payslips', 'My Variable Pay'] as const

export type HrPayrollTabId = (typeof HR_PAYROLL_TABS)[number]
export type EmployeePayrollTabId = (typeof EMPLOYEE_PAYROLL_TABS)[number]

export type PayrollPageTabId = HrPayrollTabId | SuperAdminOnlyPayrollTabId | EmployeePayrollTabId

/** @deprecated Use HR_PAYROLL_TABS — kept for docs and migrations. */
export const PAYROLL_PAGE_TABS = HR_PAYROLL_TABS

/** @deprecated Manager no longer has admin payroll access. */
export const MANAGER_PAYROLL_TABS = [] as const

export function payrollTabsForRole(role: UserRole): readonly PayrollPageTabId[] {
  if (isSuperAdminExperience(role)) return [...HR_PAYROLL_TABS]
  if (isHrAdminExperience(role)) return HR_PAYROLL_TABS
  if (isEmployeeExperience(role)) return EMPLOYEE_PAYROLL_TABS
  return []
}

export function defaultPayrollTabForRole(role: UserRole): PayrollPageTabId {
  const tabs = payrollTabsForRole(role)
  return tabs[0] ?? 'My Payslips'
}

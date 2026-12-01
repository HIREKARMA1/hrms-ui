/**
 * In-page links from remaining payroll docs/helpers (settings page removed).
 */

import type { PayrollPageTabId } from '../hooks/usePayrollPageTabs'
import type { PayrollSettingsSectionId } from './payrollSettingsSections'

export type PayrollSettingsRelatedLink = {
  tab: PayrollPageTabId
  label: string
}

export const PAYROLL_SETTINGS_INTRO_LINKS: PayrollSettingsRelatedLink[] = [
  { tab: 'Overview', label: 'Payroll overview' },
  { tab: 'Employee Payroll', label: 'Employee payroll records' },
  { tab: 'Salary Structures', label: 'Salary structures' },
  { tab: 'Variable Pay', label: 'Variable pay' },
  { tab: 'Final Settlement', label: 'Final settlement' },
]

export const PAYROLL_SETTINGS_SECTION_LINKS: Record<
  PayrollSettingsSectionId,
  PayrollSettingsRelatedLink[]
> = {
  'pay-cycle': [{ tab: 'Employee Payroll', label: 'Employee payroll records' }],
  'pay-components': [{ tab: 'Salary Structures', label: 'Employee salary structures' }],
  'pf-esi': [{ tab: 'Salary Structures', label: 'Preview PF / ESI on structures' }],
  'professional-tax': [{ tab: 'Employee Payroll', label: 'Payslips & salary records' }],
  'variable-pay': [{ tab: 'Variable Pay', label: 'Overtime, bonus & incentives' }],
  'exit-settlement': [{ tab: 'Final Settlement', label: 'Full & final cases' }],
}

/**
 * RBAC sidebar children for Leave / Payroll (same labels + routes as demo tab nav).
 * Leave children carry the same feature key the Leave page uses to guard each
 * tab, so sidebar visibility and direct URL access follow one permission rule.
 */

import { leaveTabFeature } from '@/features/leave/constants/leaveTabFeatures'
import { leaveNavChildrenForRole } from '@/features/leave/utils/leaveNavChildren'
import type { LeavePageTabId } from '@/features/leave/hooks/useLeavePageTabs'
import type { UserRole } from '@/features/leave/constants/userRoles'
import { payrollNavChildrenForRole } from '@/features/payroll/utils/payrollNavChildren'

import type { BackendRoleCode, RoleNavChild } from '../types/roles'

/** Leave → Calendar hidden from sidebar (use Office Calendar). Route `/leave/calendar` still works. */
function toLeaveNavChildren(items: { title: string; path: string }[]): RoleNavChild[] {
  return items
    .filter(({ title }) => title !== 'Calendar')
    .map(({ title, path }) => {
      const feature = leaveTabFeature(title as LeavePageTabId)
      return feature ? { title, path, feature } : { title, path }
    })
}

export function leaveNavChildrenForRbac(
  roleCode: BackendRoleCode,
  routePrefix: string,
): RoleNavChild[] {
  const role = roleCode as UserRole
  const children = leaveNavChildrenForRole(role, `${routePrefix}/leave`)
  return toLeaveNavChildren(roleCode === 'SUPER_ADMIN' ? children.filter(({ title }) => title !== 'My Leave') : children)
}

const PAYROLL_TAB_FEATURE: Record<string, RoleNavChild['feature']> = {
  Overview: 'payroll.overview',
  'Employee Payroll': 'payroll.overview',
  'Salary Structures': 'payroll.structures',
  'Variable Pay': 'payroll.variable',
  'Final Settlement': 'payroll.settlement',
  Invoices: 'finance.invoices',
  'Invoice History': 'finance.invoices',
  'My Payslips': 'payroll.payslips.self',
  'My Variable Pay': 'payroll.payslips.self',
}

export function payrollNavChildrenForRbac(
  roleCode: BackendRoleCode,
  routePrefix: string,
): RoleNavChild[] {
  const role = roleCode as UserRole
  return payrollNavChildrenForRole(role, `${routePrefix}/payroll`).map(({ title, path }) => ({
    title,
    path,
    feature: PAYROLL_TAB_FEATURE[title],
  }))
}

export function employeeLeaveNavChildren(): RoleNavChild[] {
  return toLeaveNavChildren(leaveNavChildrenForRole('EMPLOYEE', '/employee/leave'))
}

export function employeePayrollNavChildren(): RoleNavChild[] {
  return payrollNavChildrenForRole('EMPLOYEE', '/employee/payslips').map(({ title, path }) => ({
    title,
    path,
    feature: PAYROLL_TAB_FEATURE[title],
  }))
}

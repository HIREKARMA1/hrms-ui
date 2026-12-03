/**

 * Payroll write scope: company settings and monthly input saves are Super Admin workspace only (`/superadmin/payroll`).

 * HR Admin (`/hradmin/payroll`) stays read-only for those flows when signed in.

 */



import { adminWorkspaceFromPath } from '@/features/rbac/utils/adminWorkspaceFromPath'



export const HR_ADMIN_PAYROLL_POLICY_NOTICE =

  'Company payroll settings and monthly input saves are limited to Super Admin. HR Admin payroll stays read-only for those items.'



export function isSuperAdminPayrollWorkspace(pathname: string): boolean {

  return adminWorkspaceFromPath(pathname) === '/superadmin'

}



export function payrollCompanySettingsWritable(pathname: string): boolean {

  return isSuperAdminPayrollWorkspace(pathname)

}



export function payrollMonthlyInputsWritable(pathname: string): boolean {

  return isSuperAdminPayrollWorkspace(pathname)

}



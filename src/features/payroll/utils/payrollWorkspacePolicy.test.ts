import { describe, expect, it } from 'vitest'

import {
  HR_ADMIN_PAYROLL_POLICY_NOTICE,
  isSuperAdminPayrollWorkspace,
  payrollCompanySettingsWritable,
  payrollMonthlyInputsWritable,
} from './payrollWorkspacePolicy'

describe('payrollWorkspacePolicy', () => {
  it('allows payroll policy writes only on superadmin payroll paths', () => {
    expect(isSuperAdminPayrollWorkspace('/superadmin/payroll')).toBe(true)
    expect(isSuperAdminPayrollWorkspace('/superadmin/payroll/settings')).toBe(true)
    expect(isSuperAdminPayrollWorkspace('/hradmin/payroll')).toBe(false)
    expect(isSuperAdminPayrollWorkspace('/hradmin/payroll/employees')).toBe(false)
    expect(payrollCompanySettingsWritable('/superadmin/payroll')).toBe(true)
    expect(payrollCompanySettingsWritable('/hradmin/payroll')).toBe(false)
    expect(payrollMonthlyInputsWritable('/hradmin/payroll/employees')).toBe(false)
    expect(payrollMonthlyInputsWritable('/superadmin/payroll/employees')).toBe(true)
  })

  it('exposes HR admin policy copy', () => {
    expect(HR_ADMIN_PAYROLL_POLICY_NOTICE).toMatch(/Super Admin/i)
  })
})
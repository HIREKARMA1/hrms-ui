import { describe, expect, it } from 'vitest'

import { parsePayrollStatusParam, payrollPaymentStatusStatPath } from './payrollStatusQuery'

describe('payrollStatusQuery', () => {
  it('parses valid payment status from query', () => {
    expect(parsePayrollStatusParam('Pending')).toBe('Pending')
    expect(parsePayrollStatusParam(encodeURIComponent('On Hold'))).toBe('On Hold')
  })

  it('rejects unknown status values', () => {
    expect(parsePayrollStatusParam('bogus')).toBeNull()
    expect(parsePayrollStatusParam('')).toBeNull()
  })

  it('builds employee payroll deep links', () => {
    expect(payrollPaymentStatusStatPath('/hradmin/payroll', 'Pending')).toBe(
      '/hradmin/payroll/employees?status=Pending',
    )
    expect(payrollPaymentStatusStatPath('/hradmin/payroll', 'On Hold')).toBe(
      '/hradmin/payroll/employees?status=On%20Hold',
    )
  })
})
/**
 * Load the API payslip for one employee in the selected payroll month (any cycle).
 */

import { useMemo } from 'react'

import { useListPayslipsQuery } from '../api/payrollApi'
import { usePayroll } from './usePayroll'

export type PayslipApiRow = {
  id: string
  year: number
  month: number
  cycleDay: number
  workingDays?: string | number
  payableDays?: string | number
  lopDays?: string | number
  gross: string | number
  net: string | number
  salaryPaymentStatus: string
  epfStatus: string
  esiStatus: string
  salarySentAt?: string | null
  earnings?: Array<{ code?: string; name?: string; amount?: number }>
  deductions?: Array<{ code?: string; name?: string; amount?: number }>
  employerContributions?: Array<{ code?: string; name?: string; amount?: number }> | null
}

export function useEmployeeMonthPayslip(employeeId: string | undefined) {
  const { payrollMonth } = usePayroll()
  const [year, month] = useMemo(() => {
    const [y, m] = payrollMonth.split('-').map(Number)
    return [y || new Date().getFullYear(), m || new Date().getMonth() + 1] as const
  }, [payrollMonth])

  const query = useListPayslipsQuery(
    {
      employeeId: employeeId ?? '',
      year,
      month,
      page: 1,
      limit: 10,
    },
    { skip: !employeeId },
  )

  const payslips = useMemo(
    () => (query.data?.items as PayslipApiRow[] | undefined) ?? [],
    [query.data],
  )
  const payslip = payslips[0] ?? null

  return { year, month, payrollMonth, payslip, payslips, query }
}

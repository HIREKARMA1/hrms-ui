/**
 * HR month picker for payroll record maintenance.
 */

import { MonthPicker } from '@/components/ui/month-picker'

import { usePayroll } from '../hooks/usePayroll'

export function PayrollHrToolbar() {
  const { payrollMonth, setPayrollMonth } = usePayroll()

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
      <div className="w-full min-w-[160px] sm:w-[200px]">
        <span className="sr-only">Payroll month</span>
        <MonthPicker
          id="payroll-hr-month"
          value={payrollMonth}
          onChange={setPayrollMonth}
          placeholder="Payroll month"
        />
      </div>
    </div>
  )
}

/**
 * Month picker for non-HR payroll views (employee / manager).
 */

import { MonthPicker } from '@/components/ui/month-picker'

import { usePayroll } from '../hooks/usePayroll'

export function PayrollMonthField() {
  const { payrollMonth, setPayrollMonth } = usePayroll()

  return (
    <div className="w-full min-w-[160px] sm:w-[200px]">
      <span className="sr-only">Payroll month</span>
      <MonthPicker
        id="payroll-month-field"
        value={payrollMonth}
        onChange={setPayrollMonth}
        placeholder="Payroll month"
      />
    </div>
  )
}

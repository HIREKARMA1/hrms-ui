/**
 * HR-only month picker, export, and run payroll actions on Payroll page header.
 */

import { CalendarRange, FileSpreadsheet, Play } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { getApiErrorMessage } from '@/services/api/errors'

import { useLazyGetEmployeePayrollMonthQuery } from '../api/payrollApi'
import { usePayroll } from '../hooks/usePayroll'
import { usePayrollToast } from '../hooks/usePayrollToast'
import { downloadBlob } from '../utils/downloadBlob'
import { employeePayrollCsv } from '../utils/payrollRecordState'

export function PayrollHrToolbar() {
  const { payrollMonth, setPayrollMonth, setRunDialogOpen } = usePayroll()
  const { showToast } = usePayrollToast()
  const [loadMonth, monthState] = useLazyGetEmployeePayrollMonthQuery()

  async function exportMonth() {
    const [year, month] = payrollMonth.split('-').map(Number)
    try {
      const data = await loadMonth({ year, month }, true).unwrap()
      const blob = new Blob([employeePayrollCsv(data.items)], { type: 'text/csv;charset=utf-8' })
      downloadBlob(blob, `employee-payroll-${payrollMonth}.csv`)
    } catch (error) {
      showToast(getApiErrorMessage(error, 'Could not export payroll.'))
    }
  }

  return (
    <div className="flex w-full min-w-0 flex-col gap-2 sm:w-auto sm:flex-row sm:flex-nowrap sm:items-center sm:justify-end sm:gap-2">
      <label className="flex h-10 w-full min-w-0 items-center gap-2 text-sm text-hrms-text-secondary sm:w-auto">
        <span className="sr-only">Payroll month</span>
        <CalendarRange className="h-4 w-4 shrink-0 text-hrms-text-muted" aria-hidden />
        <input
          type="month"
          value={payrollMonth}
          onChange={(event) => setPayrollMonth(event.target.value)}
          className="h-10 w-full min-w-0 rounded-xl border border-hrms-border bg-white px-3 text-sm text-hrms-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hrms-focus sm:w-[11.5rem]"
          aria-label="Payroll month"
        />
      </label>
      <Button
        type="button"
        variant="outline"
        className="h-10 shrink-0 gap-2 border-hrms-border bg-hrms-lavender px-3 text-hrms-primary hover:bg-hrms-lavender/80 sm:px-4"
        disabled={monthState.isFetching}
        onClick={() => void exportMonth()}
      >
        <FileSpreadsheet className="h-4 w-4 shrink-0" aria-hidden />
        <span className="sm:hidden">Export</span>
        <span className="hidden sm:inline">Export to Excel</span>
      </Button>
      <Button
        type="button"
        className="h-10 shrink-0 gap-2 bg-hrms-primary px-3 hover:bg-hrms-primary-hover sm:px-4"
        onClick={() => setRunDialogOpen(true)}
      >
        <Play className="h-4 w-4 shrink-0" aria-hidden />
        Run payroll
      </Button>
    </div>
  )
}

/**
 * HR-only month picker, export, and run payroll actions on Payroll page header.
 */

import { CalendarRange, FileSpreadsheet, Play } from 'lucide-react'

import { Button } from '@/components/ui/button'

import { usePayroll } from '../hooks/usePayroll'
import { usePayrollToast } from '../hooks/usePayrollToast'

export function PayrollHrToolbar() {
  const { payrollMonth, setPayrollMonth, setRunDialogOpen } = usePayroll()
  const { showToast } = usePayrollToast()

  return (
    <div className="flex w-full min-w-0 flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:justify-end">
      <label className="flex w-full min-w-0 items-center gap-2 text-sm text-hrms-text-secondary sm:w-auto">
        <span className="sr-only">Payroll month</span>
        <CalendarRange className="h-4 w-4 shrink-0 text-hrms-text-muted" aria-hidden />
        <input
          type="month"
          value={payrollMonth}
          onChange={(event) => setPayrollMonth(event.target.value)}
          className="h-10 w-full min-w-0 flex-1 rounded-xl border border-hrms-border bg-white px-3 text-sm text-hrms-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hrms-focus sm:min-w-[11.5rem] sm:flex-none"
          aria-label="Payroll month"
        />
      </label>
      <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap">
        <Button
          type="button"
          variant="outline"
          className="h-10 min-w-0 gap-2 border-hrms-border bg-hrms-lavender px-3 text-hrms-primary hover:bg-hrms-lavender/80"
          onClick={() => showToast('Excel export will be available with the API.')}
        >
          <FileSpreadsheet className="h-4 w-4 shrink-0" aria-hidden />
          <span className="truncate">
            <span className="sm:hidden">Export</span>
            <span className="hidden sm:inline">Export to Excel</span>
          </span>
        </Button>
        <Button
          type="button"
          className="h-10 min-w-0 gap-2 bg-hrms-primary px-3 hover:bg-hrms-primary-hover"
          onClick={() => setRunDialogOpen(true)}
        >
          <Play className="h-4 w-4 shrink-0" aria-hidden />
          <span className="truncate">Run payroll</span>
        </Button>
      </div>
    </div>
  )
}

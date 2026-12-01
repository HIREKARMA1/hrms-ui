/**
 * Live payslip preview + PDF download for the selected employee/month.
 */

import { Download } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { getApiErrorMessage } from '@/services/api/errors'

import { useDownloadPayslipPdfMutation } from '../../../api/payrollApi'
import { useEmployeeMonthPayslip } from '../../../hooks/useEmployeeMonthPayslip'
import { usePayrollToast } from '../../../hooks/usePayrollToast'
import type { EmployeeWithComputed } from '../../../types/payroll'
import { downloadBlob } from '../../../utils/downloadBlob'
import { formatCurrency } from '../../../utils/formatCurrency'
import { formatMonth } from '../../../utils/formatMonth'

type PayslipTabProps = {
  employee: EmployeeWithComputed
}

export function PayslipTab({ employee }: PayslipTabProps) {
  const { payslip, query, payrollMonth } = useEmployeeMonthPayslip(employee.id)
  const { showToast } = usePayrollToast()
  const [downloadPdf, downloadState] = useDownloadPayslipPdfMutation()
  const monthLabel = formatMonth(payrollMonth)

  async function handleDownload() {
    if (!payslip) return
    try {
      const file = await downloadPdf(payslip.id).unwrap()
      downloadBlob(file.blob, file.fileName)
      showToast('Payslip PDF downloaded.')
    } catch (error) {
      showToast(getApiErrorMessage(error, 'Could not download payslip PDF.'))
    }
  }

  if (query.isLoading) {
    return <p className="text-sm text-hrms-text-secondary">Loading payslip…</p>
  }

  if (!payslip) {
    return (
      <div className="rounded-xl border border-dashed border-hrms-border bg-hrms-page px-4 py-8 text-center">
        <p className="text-sm font-medium text-hrms-navy">
          Salary slip not generated for {monthLabel}
        </p>
        <p className="mt-2 text-sm text-hrms-text-secondary">
          Use Generate salary slip in the footer to create the record for this employee.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4 text-sm">
      <div className="rounded-xl bg-gradient-to-br from-hrms-lavender/50 via-white to-white p-5">
        <p className="text-xs font-semibold text-hrms-navy">{monthLabel}</p>
        <p className="mt-2 text-base font-semibold text-hrms-navy">{employee.name}</p>
        <p className="text-hrms-text-muted">{employee.employeeCode || employee.id}</p>
        <p className="mt-4 text-3xl font-bold tabular-nums text-hrms-primary">
          {formatCurrency(Number(payslip.net))}
        </p>
        <p className="mt-1 text-hrms-text-secondary">
          Gross {formatCurrency(Number(payslip.gross))} · Cycle {payslip.cycleDay}
        </p>
        <p className="mt-1 text-xs text-hrms-text-muted">
          Salary {payslip.salaryPaymentStatus} · EPF {payslip.epfStatus} · ESI {payslip.esiStatus}
        </p>
      </div>
      <div className="flex justify-end">
        <Button
          type="button"
          variant="outline"
          className="gap-2"
          disabled={downloadState.isLoading}
          onClick={() => void handleDownload()}
        >
          <Download className="h-4 w-4" aria-hidden />
          {downloadState.isLoading ? 'Downloading…' : 'Download PDF'}
        </Button>
      </div>
    </div>
  )
}

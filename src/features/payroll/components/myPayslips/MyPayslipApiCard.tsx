/**
 * Live payslip summary + PDF download for My Payslips tab.
 */

import { Download } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { getApiErrorMessage } from '@/services/api/errors'
import { cn } from '@/lib/utils'

import { useDownloadPayslipPdfMutation } from '../../api/payrollApi'
import { usePayrollToast } from '../../hooks/usePayrollToast'
import { downloadBlob } from '../../utils/downloadBlob'
import { formatCurrency } from '../../utils/formatCurrency'
import { formatDate } from '../../utils/formatDate'
import { PAYROLL_SECONDARY_BUTTON } from '../shared/payrollUi'
import type { ApiPayslipRow } from './MyPayslipsTab'

type MyPayslipApiCardProps = {
  payslip: ApiPayslipRow
}

function statusLabel(value: string) {
  return value.replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase())
}

export function MyPayslipApiCard({ payslip }: MyPayslipApiCardProps) {
  const { showToast } = usePayrollToast()
  const [downloadPdf, downloadState] = useDownloadPayslipPdfMutation()
  const name = payslip.employee
    ? `${payslip.employee.firstName} ${payslip.employee.lastName}`.trim()
    : 'Your payslip'
  const code = payslip.employee?.employeeCode ?? '—'
  const period = `${String(payslip.month).padStart(2, '0')}/${payslip.year}`

  async function handleDownload() {
    try {
      const file = await downloadPdf(payslip.id).unwrap()
      downloadBlob(file.blob, file.fileName)
      showToast('Payslip PDF downloaded.')
    } catch (error) {
      showToast(getApiErrorMessage(error, 'Could not download payslip PDF.'))
    }
  }

  return (
    <Card className="overflow-hidden border-hrms-border shadow-sm">
      <CardContent className="p-0">
        <div className="bg-gradient-to-br from-hrms-lavender/50 via-white to-white px-5 py-5 sm:px-6">
          <p className="text-xs font-semibold text-hrms-navy">{period}</p>
          <p className="mt-2 text-base font-semibold text-hrms-navy">{name}</p>
          <p className="text-sm text-hrms-text-muted">{code}</p>
          <p className="mt-5 text-3xl font-bold tabular-nums tracking-tight text-hrms-primary">
            {formatCurrency(Number(payslip.net))}
          </p>
          <p className="mt-1 text-sm font-medium text-hrms-text-secondary">Net pay</p>
          <p className="mt-2 text-sm text-hrms-text-muted">
            Gross {formatCurrency(Number(payslip.gross))} · Salary{' '}
            {statusLabel(payslip.salaryPaymentStatus)}
            {payslip.salarySentAt ? ` · ${formatDate(String(payslip.salarySentAt).slice(0, 10))}` : ''}
          </p>
          <p className="mt-1 text-xs text-hrms-text-muted">
            EPF {statusLabel(payslip.epfStatus)} · ESI {statusLabel(payslip.esiStatus)}
          </p>
        </div>
        <div className="flex justify-end border-t border-hrms-border bg-hrms-page/60 px-5 py-4 sm:px-6">
          <Button
            type="button"
            variant="outline"
            className={cn(PAYROLL_SECONDARY_BUTTON, 'gap-2')}
            disabled={downloadState.isLoading}
            onClick={() => void handleDownload()}
          >
            <Download className="h-4 w-4" aria-hidden />
            {downloadState.isLoading ? 'Downloading…' : 'Download PDF'}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

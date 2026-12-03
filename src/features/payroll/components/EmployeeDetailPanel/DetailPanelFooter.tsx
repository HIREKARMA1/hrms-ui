/**
 * Record maintenance actions: generate slip with LOP/OT, mark salary/EPF, download PDF.
 */

import { useEffect, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { getApiErrorMessage } from '@/services/api/errors'

import {
  useDownloadPayslipPdfMutation,
  useUpdatePayslipStatusMutation,
} from '../../api/payrollApi'
import {
  PAYROLL_API_SWAGGER_BLOCKED,
  PAYROLL_API_SWAGGER_PENDING,
  PAYROLL_GENERATE_SWAGGER_PENDING,
} from '../../constants/payrollSwaggerPending'
import { useEmployeeMonthPayslip } from '../../hooks/useEmployeeMonthPayslip'
import { usePayroll } from '../../hooks/usePayroll'
import { usePayrollToast } from '../../hooks/usePayrollToast'
import type { EmployeeWithComputed } from '../../types/payroll'
import { downloadBlob } from '../../utils/downloadBlob'

type DetailPanelFooterProps = {
  employee: EmployeeWithComputed
}

export function DetailPanelFooter({ employee }: DetailPanelFooterProps) {
  const { reload, markAsPaid } = usePayroll()
  const { showToast } = usePayrollToast()
  const { payslip, query } = useEmployeeMonthPayslip(employee.id)

  const [cycleDay, setCycleDay] = useState<'10' | '20'>('20')
  const [lopDays, setLopDays] = useState('0')
  const [overtimeAmount, setOvertimeAmount] = useState('0')
  const [otherEarning, setOtherEarning] = useState('0')
  const [otherDeduction, setOtherDeduction] = useState('0')

  const [updateStatus, updateState] = useUpdatePayslipStatusMutation()
  const [downloadPdf, downloadState] = useDownloadPayslipPdfMutation()

  useEffect(() => {
    if (!payslip) return
    setCycleDay(String(payslip.cycleDay) as '10' | '20')
    setLopDays(String(Number(payslip.lopDays ?? 0)))
  }, [payslip])

  async function handleGenerate(_options: {
    markSalarySent?: boolean
    markEpfSent?: boolean
  }) {
    // swagger-pending: POST /payroll/payslips/generate — not in .tmp-swagger-live.js
    showToast(PAYROLL_GENERATE_SWAGGER_PENDING)
    return null
  }

  async function handleMarkSalaryPaid() {
    if (payslip) {
      if (PAYROLL_API_SWAGGER_BLOCKED) {
        showToast(PAYROLL_API_SWAGGER_PENDING)
        return
      }
      try {
        await updateStatus({ id: payslip.id, salaryPaymentStatus: 'SENT' }).unwrap()
        markAsPaid(employee.id)
        showToast(`${employee.name} salary marked as paid.`)
        reload()
        void query.refetch()
      } catch (error) {
        showToast(getApiErrorMessage(error, 'Could not mark salary paid.'))
      }
      return
    }
    await handleGenerate({ markSalarySent: true })
  }

  async function handleMarkEpfSent() {
    if (!payslip) {
      showToast('Generate the salary slip first, then mark EPF.')
      return
    }
    if (PAYROLL_API_SWAGGER_BLOCKED) {
      showToast(PAYROLL_API_SWAGGER_PENDING)
      return
    }
    try {
      await updateStatus({ id: payslip.id, epfStatus: 'SENT' }).unwrap()
      showToast('EPF marked sent.')
      void query.refetch()
    } catch (error) {
      showToast(getApiErrorMessage(error, 'Could not update EPF status.'))
    }
  }

  async function handleDownload() {
    if (!payslip) {
      showToast('No salary slip for this month yet. Generate it first.')
      return
    }
    if (PAYROLL_API_SWAGGER_BLOCKED) {
      showToast(PAYROLL_API_SWAGGER_PENDING)
      return
    }
    try {
      const file = await downloadPdf(payslip.id).unwrap()
      downloadBlob(file.blob, file.fileName)
      showToast('Payslip PDF downloaded.')
    } catch (error) {
      showToast(getApiErrorMessage(error, 'Could not download payslip PDF.'))
    }
  }

  const busy = updateState.isLoading

  return (
    <div className="w-full space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div>
          <Label>Cycle day</Label>
          <Select value={cycleDay} onValueChange={(v) => setCycleDay(v as '10' | '20')}>
            <SelectTrigger className="mt-1.5">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="10">10th</SelectItem>
              <SelectItem value="20">20th</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor={`lop-${employee.id}`}>LOP days</Label>
          <Input
            id={`lop-${employee.id}`}
            className="mt-1.5"
            value={lopDays}
            onChange={(e) => setLopDays(e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor={`ot-${employee.id}`}>Overtime amount</Label>
          <Input
            id={`ot-${employee.id}`}
            className="mt-1.5"
            value={overtimeAmount}
            onChange={(e) => setOvertimeAmount(e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor={`earn-${employee.id}`}>Other earning</Label>
          <Input
            id={`earn-${employee.id}`}
            className="mt-1.5"
            value={otherEarning}
            onChange={(e) => setOtherEarning(e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor={`ded-${employee.id}`}>Other deduction</Label>
          <Input
            id={`ded-${employee.id}`}
            className="mt-1.5"
            value={otherDeduction}
            onChange={(e) => setOtherDeduction(e.target.value)}
          />
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" disabled={busy} onClick={() => void handleGenerate({})}>
          {payslip ? 'Refresh salary slip' : 'Generate salary slip'}
        </Button>
        <Button type="button" disabled={busy} onClick={() => void handleMarkSalaryPaid()}>
          Mark salary paid
        </Button>
        <Button type="button" variant="outline" disabled={busy || !payslip} onClick={() => void handleMarkEpfSent()}>
          Mark EPF sent
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={!payslip || downloadState.isLoading}
          onClick={() => void handleDownload()}
        >
          {downloadState.isLoading ? 'Downloading…' : 'Download payslip'}
        </Button>
      </div>
      {payslip ? (
        <p className="text-xs text-hrms-text-muted">
          Slip on file · Salary {payslip.salaryPaymentStatus} · EPF {payslip.epfStatus} · ESI{' '}
          {payslip.esiStatus} · Net {Number(payslip.net).toLocaleString('en-IN')}
        </p>
      ) : (
        <p className="text-xs text-hrms-text-muted">
          No salary slip for this month yet. Enter adjustments, then generate.
        </p>
      )}
    </div>
  )
}

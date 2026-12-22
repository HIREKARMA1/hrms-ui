import { Download, Flag } from 'lucide-react'

import { Button } from '@/components/ui/button'

import type { MyPayslipDto, MyPayslipsDto } from '../../types/payslipRecords'
import { monthLabel } from '../../utils/payrollRecordState'
import { myPayslipDocumentData } from '../../utils/payslipDocumentData'
import { RecordDialog } from '../employeePayroll/RecordDialog'
import { PayslipDocument } from '../payslip/PayslipDocument'

const HR_EMAIL = (import.meta.env.VITE_HR_EMAIL as string | undefined) ?? 'hr@hirekarma.in'

function issueHref(slip: MyPayslipDto, employee: NonNullable<MyPayslipsDto['employee']>) {
  const period = monthLabel(slip.year, slip.month)
  const subject = `Payslip issue · ${period} · ${employee.code}`
  const body = `Hi HR,\n\nSomething looks wrong in my ${period} payslip (revision ${slip.revisionNo}).\n\nDetails:\n\n${employee.name} (${employee.code})`
  return `mailto:${HR_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}

export function MyPayslipViewDialog({
  slip,
  employee,
  downloading,
  onDownload,
  onClose,
}: {
  slip: MyPayslipDto
  employee: NonNullable<MyPayslipsDto['employee']>
  downloading: boolean
  onDownload: () => void
  onClose: () => void
}) {
  return (
    <RecordDialog
      title={`Payslip · ${monthLabel(slip.year, slip.month)}`}
      description={
        slip.revisionNo > 1 ? `Revision ${slip.revisionNo} · replaces the earlier slip` : 'Your salary slip'
      }
      size="md"
      onClose={onClose}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button asChild type="button" variant="outline" className="gap-2">
            <a href={issueHref(slip, employee)}>
              <Flag className="h-4 w-4" aria-hidden />
              Report an issue
            </a>
          </Button>
          <Button type="button" className="gap-2" disabled={downloading} onClick={onDownload}>
            <Download className="h-4 w-4" aria-hidden />
            {downloading ? 'Downloading…' : 'Download PDF'}
          </Button>
        </div>
      }
    >
      <div className="flex justify-center">
        <PayslipDocument data={myPayslipDocumentData(slip, employee)} width={520} />
      </div>
    </RecordDialog>
  )
}

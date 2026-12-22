import type { PayslipDocumentData } from '../components/payslip/PayslipDocument'
import type { MyPayslipDto, PayslipDetailDto } from '../types/payslipRecords'

/** Draft revision when asked and present, otherwise the published slip. */
export function payslipDocumentData(
  data: PayslipDetailDto,
  useDraft: boolean,
): PayslipDocumentData {
  const revision = useDraft && data.draft ? data.draft : (data.published ?? null)
  const firstPayment = data.payments[0]
  const bank = firstPayment?.bankName ?? data.employee.bankName
  const account = firstPayment?.accountMasked ?? data.employee.accountMasked
  return {
    employeeName: `${data.employee.firstName} ${data.employee.lastName}`.trim(),
    employeeCode: data.employee.employeeCode,
    designation: data.employee.designation,
    year: data.year,
    month: data.month,
    payDate: firstPayment?.paidOn ?? data.salarySentAt,
    workingDays: revision?.workingDays ?? data.workingDays,
    payableDays: revision?.payableDays ?? data.payableDays,
    lopDays: revision?.lopDays ?? data.lopDays,
    earnings: revision?.earnings ?? data.earnings,
    deductions: revision?.deductions ?? data.deductions,
    net: revision?.net ?? data.net,
    bankLabel: [bank, account].filter(Boolean).join(' · ') || null,
    paymentMode: firstPayment?.mode ?? null,
    revisionNo: revision?.revisionNo ?? data.publishedRevisionNo,
    isDraft: revision?.status === 'DRAFT',
  }
}

export function myPayslipDocumentData(
  slip: MyPayslipDto,
  employee: { name: string; code: string; designation: string | null },
): PayslipDocumentData {
  return {
    employeeName: employee.name,
    employeeCode: employee.code,
    designation: employee.designation,
    year: slip.year,
    month: slip.month,
    payDate: slip.paidOn,
    workingDays: slip.workingDays,
    payableDays: slip.payableDays,
    lopDays: slip.lopDays,
    earnings: slip.earnings,
    deductions: slip.deductions,
    net: slip.net,
    bankLabel: slip.bankLabel,
    paymentMode: slip.paymentMode,
    revisionNo: slip.revisionNo,
    isDraft: false,
  }
}

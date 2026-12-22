/**
 * Employee portal: latest payslip card, payslip history by year, view and download.
 */

import { Download } from 'lucide-react'
import { useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { LeaveEmployeeLinkNotice } from '@/features/leave/components/shared/LeaveEmployeeLinkNotice'
import { useLeaveViewer } from '@/features/leave/hooks/useLeaveViewer'
import { cn } from '@/lib/utils'
import { getApiErrorMessage } from '@/services/api/errors'

import { useDownloadPayslipPdfMutation, useListMyPayslipsQuery } from '../../api/payrollApi'
import { usePayroll } from '../../hooks/usePayroll'
import { usePayrollToast } from '../../hooks/usePayrollToast'
import type { MyPayslipDto, SalaryState } from '../../types/payslipRecords'
import { downloadBlob } from '../../utils/downloadBlob'
import { formatCurrency } from '../../utils/formatCurrency'
import {
  featuredPayslip,
  MY_SALARY_LABEL,
  paidLine,
  paidOnLabel,
  payslipYears,
} from '../../utils/myPayslips'
import { monthLabel } from '../../utils/payrollRecordState'
import { payrollThClass, payrollTheadClass, payrollTrClass } from '../shared/payrollTableLayout'
import { MyPayslipViewDialog } from './MyPayslipViewDialog'

const STATUS_TONE: Record<SalaryState, string> = {
  PENDING: 'bg-amber-50 text-amber-700',
  PARTIAL: 'bg-amber-50 text-amber-700',
  PAID: 'bg-emerald-50 text-emerald-700',
  OVERPAID: 'bg-emerald-50 text-emerald-700',
}

export function MyPayslipsTab() {
  const { payrollMonth } = usePayroll()
  const { viewer } = useLeaveViewer()
  const { showToast } = usePayrollToast()
  const query = useListMyPayslipsQuery(undefined, { skip: !viewer.employeeId })
  const [downloadPdf] = useDownloadPayslipPdfMutation()
  const [downloadingId, setDownloadingId] = useState<string | null>(null)
  const [viewId, setViewId] = useState<string | null>(null)

  const items = useMemo(() => query.data?.items ?? [], [query.data])
  const employee = query.data?.employee ?? null
  const featured = featuredPayslip(items, payrollMonth)
  const years = payslipYears(items, featured?.year ?? Number(payrollMonth.slice(0, 4)))
  const [year, setYear] = useState<number | null>(null)
  const activeYear = year ?? years[0]
  const yearItems = items.filter((s) => s.year === activeYear)
  const viewing = items.find((s) => s.id === viewId) ?? null

  async function download(slip: MyPayslipDto) {
    setDownloadingId(slip.id)
    try {
      const file = await downloadPdf(slip.id).unwrap()
      downloadBlob(file.blob, file.fileName)
    } catch (error) {
      showToast(getApiErrorMessage(error, 'Could not download payslip PDF.'))
    } finally {
      setDownloadingId(null)
    }
  }

  if (!viewer.employeeId) {
    return (
      <div className="mx-auto max-w-3xl">
        <LeaveEmployeeLinkNotice />
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold text-hrms-navy">My Payslips</h2>
          <p className="mt-1 text-sm text-hrms-text-secondary">
            View and download your salary slips any time.
          </p>
        </div>
        <Select value={String(activeYear)} onValueChange={(v) => setYear(Number(v))}>
          <SelectTrigger className="w-28 bg-white" aria-label="Year">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {years.map((y) => (
              <SelectItem key={y} value={String(y)}>
                {y}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {query.isLoading ? (
        <p className="text-sm text-hrms-text-secondary">Loading payslips…</p>
      ) : query.isError ? (
        <p className="text-sm text-rose-600">
          {getApiErrorMessage(query.error, 'Could not load payslips')}
        </p>
      ) : (
        <>
          {featured ? (
            <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-emerald-100 bg-gradient-to-r from-emerald-50/80 via-white to-emerald-50/40 px-5 py-4">
              <div className="min-w-0">
                {featured.isNew ? (
                  <span className="rounded-full bg-emerald-700 px-2 py-0.5 text-xs font-semibold text-white">
                    New
                  </span>
                ) : null}
                <p className="mt-1.5 text-lg font-semibold text-hrms-navy">
                  Your {monthLabel(featured.year, featured.month)} payslip is ready
                </p>
                <p className="text-sm text-hrms-text-secondary">{paidLine(featured)}</p>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <div className="text-right">
                  <p className="text-xs text-hrms-text-muted">Net pay</p>
                  <p className="text-3xl font-bold tabular-nums text-emerald-800">
                    {formatCurrency(featured.net)}
                  </p>
                </div>
                <Button
                  type="button"
                  className="bg-emerald-700 hover:bg-emerald-800"
                  onClick={() => setViewId(featured.id)}
                >
                  View payslip
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="gap-2 bg-white"
                  disabled={downloadingId === featured.id}
                  onClick={() => void download(featured)}
                >
                  <Download className="h-4 w-4" aria-hidden />
                  Download PDF
                </Button>
              </div>
            </section>
          ) : (
            <section className="rounded-xl border border-dashed border-hrms-border bg-white px-5 py-5">
              <p className="text-sm font-medium text-hrms-navy">
                Salary slip not generated for {monthLabel(Number(payrollMonth.slice(0, 4)), Number(payrollMonth.slice(5, 7)))}
              </p>
              <p className="mt-1 text-sm text-hrms-text-secondary">
                Once HR processes your salary, the slip will appear here for viewing and download.
              </p>
            </section>
          )}

          <section className="overflow-hidden rounded-xl border border-hrms-border bg-white">
            <h3 className="px-5 py-4 text-base font-semibold text-hrms-navy">Payslip history</h3>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className={payrollTheadClass}>
                  <tr>
                    <th className={payrollThClass('text')}>Month</th>
                    <th className={payrollThClass('money')}>Gross</th>
                    <th className={payrollThClass('money')}>Deductions</th>
                    <th className={payrollThClass('money')}>Net pay</th>
                    <th className={payrollThClass('text')}>Paid on</th>
                    <th className={payrollThClass('text')}>Status</th>
                    <th className={payrollThClass('actions')}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {yearItems.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-hrms-text-secondary">
                        No payslips for {activeYear}.
                      </td>
                    </tr>
                  ) : (
                    yearItems.map((slip) => (
                      <tr key={slip.id} className={payrollTrClass}>
                        <td className="px-4 py-3 font-semibold text-hrms-navy">
                          {monthLabel(slip.year, slip.month)}
                          {slip.revisionNo > 1 ? (
                            <span className="ml-2 text-xs font-normal text-hrms-text-muted">
                              Rev {slip.revisionNo}
                            </span>
                          ) : null}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums">{formatCurrency(slip.gross)}</td>
                        <td className="px-4 py-3 text-right tabular-nums">
                          {formatCurrency(slip.deductionsTotal)}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold tabular-nums text-hrms-navy">
                          {formatCurrency(slip.net)}
                        </td>
                        <td className="px-4 py-3 text-hrms-text-secondary">{paidOnLabel(slip)}</td>
                        <td className="px-4 py-3">
                          <span
                            className={cn(
                              'rounded-full px-2 py-0.5 text-xs font-medium',
                              STATUS_TONE[slip.salaryState],
                            )}
                          >
                            {MY_SALARY_LABEL[slip.salaryState]}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-2">
                            <Button type="button" size="sm" variant="outline" onClick={() => setViewId(slip.id)}>
                              View
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className="gap-1.5 border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                              disabled={downloadingId === slip.id}
                              onClick={() => void download(slip)}
                            >
                              <Download className="h-3.5 w-3.5" aria-hidden />
                              PDF
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
          <p className="text-sm text-hrms-text-secondary">
            Something looks wrong? Open a payslip and use “Report an issue” to reach HR.
          </p>
        </>
      )}

      {viewing && employee ? (
        <MyPayslipViewDialog
          slip={viewing}
          employee={employee}
          downloading={downloadingId === viewing.id}
          onDownload={() => void download(viewing)}
          onClose={() => setViewId(null)}
        />
      ) : null}
    </div>
  )
}

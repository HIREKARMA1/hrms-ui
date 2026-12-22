/**
 * Run payroll from the page header: generate slips for every employee who does not
 * have one yet this month, using LOP from approved leave.
 */

import { useState } from 'react'

import { getApiErrorMessage } from '@/services/api/errors'

import {
  useGenerateEmployeePayslipMutation,
  useGetEmployeePayrollMonthQuery,
} from '../api/payrollApi'
import { usePayroll } from '../hooks/usePayroll'
import { usePayrollToast } from '../hooks/usePayrollToast'
import { formatCurrency } from '../utils/formatCurrency'
import { monthLabel } from '../utils/payrollRecordState'
import {
  PayrollDialogBody,
  PayrollDialogCloseButton,
  PayrollDialogContent,
  PayrollDialogFooter,
  PayrollDialogFooterActions,
  PayrollDialogHeader,
  PayrollDialogOverlay,
  PayrollDialogPortal,
  PayrollDialogRoot,
} from './shared/PayrollDialog'

export function RunPayrollDialog() {
  const { payrollMonth, runDialogOpen, setRunDialogOpen } = usePayroll()
  const { showToast } = usePayrollToast()
  const [year, month] = payrollMonth.split('-').map(Number)
  const query = useGetEmployeePayrollMonthQuery({ year, month }, { skip: !runDialogOpen })
  const [generate] = useGenerateEmployeePayslipMutation()
  const [running, setRunning] = useState(false)

  const rows = query.data?.items ?? []
  const ready = rows.filter((r) => r.nextStep === 'PROCESS' && r.structure)
  const missing = rows.filter((r) => r.nextStep === 'NO_STRUCTURE')
  const outdated = rows.filter((r) => r.slipState === 'OUTDATED')
  const expectedNet = ready.reduce((s, r) => s + (r.expected?.net ?? 0), 0)

  async function run() {
    setRunning(true)
    let done = 0
    for (const row of ready) {
      try {
        await generate({ employeeId: row.employeeId, year, month, lopDays: row.suggestedLop.days }).unwrap()
        done += 1
      } catch (error) {
        showToast(getApiErrorMessage(error, `Could not generate the slip for ${row.name}.`))
      }
    }
    setRunning(false)
    setRunDialogOpen(false)
    showToast(`${done} slip(s) generated for ${monthLabel(year, month, true)}.`)
  }

  return (
    <PayrollDialogRoot open={runDialogOpen} onOpenChange={setRunDialogOpen}>
      <PayrollDialogPortal>
        <PayrollDialogOverlay />
        <PayrollDialogContent size="sm" aria-describedby="run-payroll-desc">
          <PayrollDialogHeader
            title={`Run payroll · ${monthLabel(year, month, true)}`}
            description={
              query.isLoading
                ? 'Checking employees…'
                : `${ready.length} employee(s) are ready for a salary slip.`
            }
            descriptionId="run-payroll-desc"
          />
          <PayrollDialogBody className="space-y-3">
            <p className="text-hrms-text-secondary">
              Slips are generated with LOP days from approved leave. Review and adjust any
              employee afterwards with Process.
            </p>
            {ready.length > 0 ? (
              <p className="rounded-lg bg-emerald-50 px-3 py-2 text-emerald-900">
                Expected net payout for new slips: <strong>{formatCurrency(expectedNet)}</strong>
              </p>
            ) : null}
            {missing.length > 0 ? (
              <p className="rounded-lg bg-amber-50 px-3 py-2 text-amber-900">
                {missing.length} employee(s) have no salary structure and will be skipped.
              </p>
            ) : null}
            {outdated.length > 0 ? (
              <p className="rounded-lg bg-amber-50 px-3 py-2 text-amber-900">
                {outdated.length} slip(s) are outdated. Revise them from the salary records table.
              </p>
            ) : null}
          </PayrollDialogBody>
          <PayrollDialogFooter>
            <PayrollDialogFooterActions
              primaryLabel={running ? 'Generating…' : `Generate ${ready.length} slip(s)`}
              primaryDisabled={running || ready.length === 0}
              onPrimary={() => void run()}
            />
          </PayrollDialogFooter>
          <PayrollDialogCloseButton />
        </PayrollDialogContent>
      </PayrollDialogPortal>
    </PayrollDialogRoot>
  )
}

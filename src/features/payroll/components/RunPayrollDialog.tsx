/**
 * Modal to create a payroll run for cycle day 10 or 20, calculate, lock, and mark salary sent.
 */

import { useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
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
  useCalculatePayrollRunMutation,
  useCreatePayrollRunMutation,
  useLazyPreviewPayrollEligibleQuery,
  useLockPayrollRunMutation,
  useMarkPayrollSalarySentMutation,
} from '../api/payrollApi'
import { usePayroll } from '../hooks/usePayroll'
import { usePayrollToast } from '../hooks/usePayrollToast'
import { PAYROLL_API_SWAGGER_BLOCKED, PAYROLL_API_SWAGGER_PENDING } from '../constants/payrollSwaggerPending'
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
  const {
    employees,
    runDialogOpen,
    setRunDialogOpen,
    payrollMonth,
    advancePayrollStage,
    reload,
  } = usePayroll()
  const { showToast } = usePayrollToast()

  const [cycleDay, setCycleDay] = useState<'10' | '20'>('20')
  const [busy, setBusy] = useState(false)
  const [eligibleCount, setEligibleCount] = useState<number | null>(null)

  const [createRun] = useCreatePayrollRunMutation()
  const [previewEligible] = useLazyPreviewPayrollEligibleQuery()
  const [calculateRun] = useCalculatePayrollRunMutation()
  const [lockRun] = useLockPayrollRunMutation()
  const [markSent] = useMarkPayrollSalarySentMutation()

  const { year, month } = useMemo(() => {
    const [y, m] = payrollMonth.split('-').map(Number)
    return { year: y || new Date().getFullYear(), month: m || new Date().getMonth() + 1 }
  }, [payrollMonth])

  const pendingLocal = employees.filter((item) => item.status === 'Pending').length

  async function handleRun(sendSalary: boolean) {
    if (PAYROLL_API_SWAGGER_BLOCKED) {
      showToast(PAYROLL_API_SWAGGER_PENDING)
      return
    }
    setBusy(true)
    try {
      const run = (await createRun({
        year,
        month,
        cycleDay: Number(cycleDay) as 10 | 20,
      }).unwrap()) as { id: string }

      const preview = (await previewEligible(run.id).unwrap()) as {
        eligible?: unknown[]
      }
      setEligibleCount(preview.eligible?.length ?? 0)

      const calc = (await calculateRun({ id: run.id, body: {} }).unwrap()) as {
        payslips?: Array<{ id: string }>
      }
      await lockRun(run.id).unwrap()

      if (sendSalary && calc.payslips?.length) {
        await markSent({
          id: run.id,
          payslipIds: calc.payslips.map((p) => p.id),
        }).unwrap()
        showToast('Payroll locked and salary marked sent. Update EPF/ESI statuses as needed.')
      } else {
        showToast('Payroll calculated and locked. Mark salary sent when bank credit is done.')
      }
      advancePayrollStage()
      reload()
      setRunDialogOpen(false)
    } catch (error) {
      showToast(getApiErrorMessage(error, 'Could not run payroll.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <PayrollDialogRoot open={runDialogOpen} onOpenChange={setRunDialogOpen}>
      <PayrollDialogPortal>
        <PayrollDialogOverlay />
        <PayrollDialogContent size="sm" aria-describedby="run-payroll-desc">
          <PayrollDialogHeader
            title="Run payroll"
            descriptionId="run-payroll-desc"
            description={`Period ${payrollMonth}. Choose cycle day 10 or 20, then calculate and lock.`}
          />
          <PayrollDialogBody>
            <div className="space-y-3 text-sm">
              <div>
                <Label>Salary cycle day</Label>
                <Select value={cycleDay} onValueChange={(v) => setCycleDay(v as '10' | '20')}>
                  <SelectTrigger className="mt-1.5">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="10">10th of the month</SelectItem>
                    <SelectItem value="20">20th of the month</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <p className="text-text-secondary">
                Local roster pending: <strong>{pendingLocal}</strong>
                {eligibleCount != null ? (
                  <>
                    {' '}
                    · Last eligible preview: <strong>{eligibleCount}</strong>
                  </>
                ) : null}
              </p>
              <p className="text-xs text-text-secondary">
                After salary is sent, update each payslip EPF/ESI status to Sent or Settled from the
                payslip list.
              </p>
            </div>
          </PayrollDialogBody>
          <PayrollDialogFooter>
            <div className="flex flex-wrap justify-end gap-2">
              <PayrollDialogCloseButton />
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => void handleRun(false)}
              >
                {busy ? 'Working…' : 'Calculate & lock'}
              </Button>
              <PayrollDialogFooterActions
                primaryLabel={busy ? 'Working…' : 'Lock & mark salary sent'}
                onPrimary={() => void handleRun(true)}
                primaryDisabled={busy}
              />
            </div>
          </PayrollDialogFooter>
        </PayrollDialogContent>
      </PayrollDialogPortal>
    </PayrollDialogRoot>
  )
}

import { Info } from 'lucide-react'
import { useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getApiErrorMessage } from '@/services/api/errors'

import {
  useGenerateEmployeePayslipMutation,
  useGetPayslipQuery,
  useUpdatePayslipStatusMutation,
} from '../../api/payrollApi'
import type { EmployeeMonthRow, PayslipRevisionDto } from '../../types/payslipRecords'
import type { SalaryStructure } from '../../types/salaryStructure'
import { formatCurrency } from '../../utils/formatCurrency'
import { monthLabel, processPreview } from '../../utils/payrollRecordState'
import { prefillVariable } from '../../utils/variablePayView'
import { MetricTile, Notice, RecordDialog, StepTracker, type TrackerStep } from './RecordDialog'

type Props = {
  row: EmployeeMonthRow
  year: number
  month: number
  structure: SalaryStructure | undefined
  onClose: () => void
  onOpenPayment: () => void
  onOpenPayslip: () => void
  showToast: (message: string) => void
}

function trackerSteps(row: EmployeeMonthRow): TrackerStep[] {
  const slipDone = row.slipState === 'GENERATED'
  const paid = row.salaryState === 'PAID' || row.salaryState === 'OVERPAID'
  const epf = row.payslip?.epfStatus
  const epfDone = epf === 'SENT' || epf === 'SETTLED' || epf === 'NOT_APPLICABLE'
  return [
    { label: 'Inputs', state: 'done' },
    { label: 'Review', state: 'done' },
    { label: 'Generate slip', state: slipDone ? 'done' : 'current' },
    { label: 'Paid', state: paid ? 'done' : slipDone ? 'current' : 'todo' },
    { label: 'EPF', state: epfDone && row.payslip ? 'done' : paid ? 'current' : 'todo' },
  ]
}

export function ProcessSalaryDialog(props: Props) {
  const slipId = props.row.payslip?.id
  const detail = useGetPayslipQuery(slipId ?? '', { skip: !slipId })
  const base = detail.data?.draft ?? detail.data?.published ?? null
  const ready = !slipId || Boolean(detail.data) || detail.isError

  return (
    <RecordDialog
      title={`Process salary · ${props.row.name}`}
      description={`${props.row.employeeCode} · ${monthLabel(props.year, props.month, true)}`}
      header={<StepTracker steps={trackerSteps(props.row)} />}
      size="lg"
      onClose={props.onClose}
    >
      {ready ? (
        <ProcessForm key={base?.id ?? 'new'} {...props} base={base} />
      ) : (
        <p className="text-hrms-text-secondary">Loading saved inputs…</p>
      )}
    </RecordDialog>
  )
}

function ProcessForm({
  row,
  year,
  month,
  structure,
  onClose,
  onOpenPayment,
  onOpenPayslip,
  showToast,
  base,
}: Props & { base: PayslipRevisionDto | null }) {
  const initialLop = row.draft?.lopDays ?? row.expected?.lopDays ?? row.suggestedLop.days
  const variable = row.variable
  const prefill = prefillVariable(base, variable)
  const [lopDays, setLopDays] = useState(String(initialLop))
  const [overtimeAmount, setOvertimeAmount] = useState(String(prefill.overtimeAmount))
  const [otherEarning, setOtherEarning] = useState(String(prefill.otherEarning))
  const [otherDeduction, setOtherDeduction] = useState(String(base?.otherDeduction ?? 0))
  const [generate, generateState] = useGenerateEmployeePayslipMutation()
  const [updateStatus, statusState] = useUpdatePayslipStatusMutation()

  const preview = useMemo(
    () =>
      processPreview(structure, {
        lopDays: Number(lopDays) || 0,
        overtimeAmount: Number(overtimeAmount) || 0,
        otherEarning: Number(otherEarning) || 0,
        otherDeduction: Number(otherDeduction) || 0,
        workingDays: base?.workingDays,
      }),
    [structure, lopDays, overtimeAmount, otherEarning, otherDeduction, base?.workingDays],
  )

  const slip = row.payslip
  const netDiffers = Boolean(slip && preview && Math.abs(preview.net - slip.net) >= 1)
  const suggestion = row.suggestedLop

  async function runGenerate() {
    try {
      const result = await generate({
        employeeId: row.employeeId,
        year,
        month,
        lopDays: Number(lopDays) || 0,
        overtimeAmount: Number(overtimeAmount) || 0,
        otherEarning: Number(otherEarning) || 0,
        otherDeduction: Number(otherDeduction) || 0,
        ...(base ? { workingDays: base.workingDays } : {}),
      }).unwrap()
      showToast(result.resultMessage || 'Payslip generated.')
      if (result.draft) onOpenPayslip()
      else onClose()
    } catch (error) {
      showToast(getApiErrorMessage(error, 'Could not generate the payslip.'))
    }
  }

  async function markEpfSent() {
    if (!slip) return
    try {
      await updateStatus({ id: slip.id, epfStatus: 'SENT' }).unwrap()
      showToast('EPF marked sent.')
    } catch (error) {
      showToast(getApiErrorMessage(error, 'Could not mark EPF sent.'))
    }
  }

  const inputs: Array<[string, string, (v: string) => void, string?]> = [
    ['LOP days', lopDays, setLopDays, 'auto'],
    ['Overtime amount', overtimeAmount, setOvertimeAmount],
    ['Other earning', otherEarning, setOtherEarning],
    ['Other deduction', otherDeduction, setOtherDeduction],
  ]

  return (
    <div className="space-y-4">
      {!row.structure ? (
        <Notice tone="warning">
          No salary structure is in effect for this month. Set one under Salary Structures first.
        </Notice>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {inputs.map(([label, value, onChange, hint]) => (
          <div key={label}>
            <Label className="text-xs font-semibold text-hrms-navy">
              {label}
              {hint ? <span className="font-normal text-hrms-text-muted"> · {hint}</span> : null}
            </Label>
            <Input
              className="mt-1.5"
              inputMode="decimal"
              value={value}
              onChange={(e) => onChange(e.target.value)}
            />
          </div>
        ))}
      </div>

      <Notice tone="info">
        <span className="inline-flex items-start gap-2">
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          {suggestion.days > 0 ? (
            <span>
              LOP is filled from approved leave: <strong>{suggestion.days} unpaid day(s)</strong>
              {suggestion.dates.length ? ` (${suggestion.dates.join(', ')})` : ''}. You can edit it.
            </span>
          ) : (
            <span>No unpaid leave is approved for this month. Enter LOP days if needed.</span>
          )}
        </span>
      </Notice>

      {variable && (variable.overtime > 0 || variable.other > 0) ? (
        <Notice tone="info">
          Approved variable pay: OT {formatCurrency(variable.overtime)} · Bonus{' '}
          {formatCurrency(variable.bonus)} · Incentive {formatCurrency(variable.incentive)}. Overtime
          goes into Overtime amount; bonus and incentives into Other earning.
        </Notice>
      ) : null}
      {variable && variable.pendingCount > 0 ? (
        <Notice tone="warning">
          {variable.pendingCount} variable pay entr{variable.pendingCount === 1 ? 'y' : 'ies'} worth{' '}
          <strong>{formatCurrency(variable.pendingAmount)}</strong> {variable.pendingCount === 1 ? 'is' : 'are'}{' '}
          waiting for approval and {variable.pendingCount === 1 ? 'is' : 'are'} not included. Approve under
          Variable Pay first, or revise the slip later.
        </Notice>
      ) : null}

      {preview ? (
        <>
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold text-hrms-navy">Salary price list</p>
              <p className="text-xs text-hrms-text-muted">
                Payable {preview.payableDays}/{preview.workingDays} days · LOP {preview.lopDays}
              </p>
            </div>
            <div className="overflow-hidden rounded-xl border border-hrms-border">
              <table className="w-full text-left text-sm">
                <thead className="bg-hrms-muted-bg text-[11px] font-semibold tracking-wide text-hrms-text-secondary uppercase">
                  <tr>
                    <th className="px-3 py-2">Component</th>
                    <th className="px-3 py-2 text-right">Full month</th>
                    <th className="px-3 py-2 text-right">After LOP</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.earnings.map((line) => (
                    <tr key={line.code} className="border-t border-hrms-border/60">
                      <td className="px-3 py-2 text-hrms-text-secondary">{line.name}</td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {formatCurrency(line.full)}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums text-hrms-navy">
                        {formatCurrency(line.payable)}
                      </td>
                    </tr>
                  ))}
                  <tr className="border-t border-hrms-border/60 font-semibold">
                    <td className="px-3 py-2">Gross</td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {formatCurrency(
                        preview.earnings.reduce((s, l) => s + l.full, 0),
                      )}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {formatCurrency(preview.gross)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex items-center justify-between text-sm">
            <span className="text-hrms-text-secondary">
              LOP deduction ({preview.lopDays} day{preview.lopDays === 1 ? '' : 's'})
            </span>
            <span className="font-semibold tabular-nums text-hrms-danger">
              −{formatCurrency(preview.lopDeduction)}
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <MetricTile label="Gross (after LOP)" value={formatCurrency(preview.gross)} />
            <MetricTile
              label="PF / ESI / PT / other"
              value={formatCurrency(preview.totalDeductions)}
            />
            <MetricTile label="Net pay" value={formatCurrency(preview.net)} emphasize />
          </div>

          {row.draft ? (
            <Notice tone="warning">
              Revision {row.draft.revisionNo} is saved as a draft (net{' '}
              <strong>{formatCurrency(row.draft.net)}</strong>). Open Payslip to publish it, or
              generate again to replace the draft.
            </Notice>
          ) : netDiffers && slip ? (
            <Notice tone="warning">
              A slip was already generated with net <strong>{formatCurrency(slip.net)}</strong>.
              The recalculated net is <strong>{formatCurrency(preview.net)}</strong>. Revise the
              slip to update it.
            </Notice>
          ) : null}
        </>
      ) : row.structure ? (
        <p className="text-hrms-text-secondary">Salary structure lines are not loaded yet.</p>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hrms-border pt-4">
        <Button
          type="button"
          variant="outline"
          disabled={!slip || slip.epfStatus !== 'PENDING' || statusState.isLoading}
          onClick={() => void markEpfSent()}
        >
          Mark EPF sent
        </Button>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" disabled={!slip} onClick={onOpenPayment}>
            Mark salary paid
          </Button>
          <Button
            type="button"
            disabled={!row.structure || generateState.isLoading}
            onClick={() => void runGenerate()}
          >
            {generateState.isLoading
              ? 'Saving…'
              : slip
                ? 'Revise slip'
                : 'Generate slip'}
          </Button>
        </div>
      </div>
    </div>
  )
}

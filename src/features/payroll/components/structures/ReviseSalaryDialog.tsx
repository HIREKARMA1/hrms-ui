/**
 * Increment an employee's salary by %, by new CTC, or hand off to manual editing.
 * Shows Current vs Revised per component and saves a new version from the effective date.
 */

import { Check, Info } from 'lucide-react'
import { useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import { getApiErrorMessage } from '@/services/api/errors'

import { useCreateSalaryVersionMutation } from '../../api/payrollApi'
import { SALARY_REVISION_REASONS } from '../../constants/salaryTemplates'
import type { SalaryStructure, StructureLine } from '../../types/salaryStructure'
import { formatCurrency } from '../../utils/formatCurrency'
import { formatDate } from '../../utils/formatDate'
import { structureSaveBody } from '../../utils/mapSalaryVersion'
import { firstOfNextMonth } from '../../utils/salaryDates'
import {
  hasBalancingLine,
  resolveSalaryLines,
  reviseStructureLines,
  type ResolvedLine,
} from '../../utils/salaryLineCalc'
import {
  PayrollDialogBody,
  PayrollDialogCloseButton,
  PayrollDialogContent,
  PayrollDialogFooter,
  PayrollDialogHeader,
  PayrollDialogOverlay,
  PayrollDialogPortal,
  PayrollDialogRoot,
} from '../shared/PayrollDialog'
import { PAYROLL_DIALOG_SELECT } from '../shared/payrollUi'

type ReviseMode = 'percent' | 'ctc' | 'manual'

const MODES: Array<{ id: ReviseMode; label: string }> = [
  { id: 'percent', label: 'Increment %' },
  { id: 'ctc', label: 'New CTC' },
  { id: 'manual', label: 'Edit manually' },
]

const FIELD_INPUT =
  'h-10 w-full rounded-xl border border-hrms-border bg-white px-3 text-sm text-hrms-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hrms-focus'

type ReviseSalaryDialogProps = {
  structure: SalaryStructure
  employee: { name: string; employeeCode: string; department: string }
  onClose: () => void
  onSaved: (message: string) => void
  onEditManually: (preset: {
    effectiveFrom: string
    reason: string
    monthlyCtc: number
    lines: StructureLine[]
  }) => void
}

function lineLabel(line: StructureLine) {
  return line.calcMode === 'PERCENT_OF' ? `${line.name} (${line.percent ?? 0}%)` : line.name
}

export function ReviseSalaryDialog({
  structure,
  employee,
  onClose,
  onSaved,
  onEditManually,
}: ReviseSalaryDialogProps) {
  const [createVersion, { isLoading }] = useCreateSalaryVersionMutation()
  const lines = useMemo(() => structure.lines ?? [], [structure.lines])
  const current = useMemo(
    () => resolveSalaryLines(structure.monthlyCtc ?? 0, lines, structure.flags),
    [lines, structure.monthlyCtc, structure.flags],
  )
  const currentCtc = structure.totals?.ctc ?? current.totals.ctc

  const [mode, setMode] = useState<ReviseMode>('percent')
  const [percentInput, setPercentInput] = useState('10')
  const [ctcInput, setCtcInput] = useState('')
  const [effectiveFrom, setEffectiveFrom] = useState(firstOfNextMonth())
  const [reason, setReason] = useState<string>(SALARY_REVISION_REASONS[0])
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | null>(null)

  const nextCtc =
    mode === 'ctc'
      ? Number(ctcInput) || 0
      : Math.round(currentCtc * (1 + (Number(percentInput) || 0) / 100))
  const revisedLines = useMemo(
    () => reviseStructureLines(lines, currentCtc, nextCtc),
    [lines, currentCtc, nextCtc],
  )
  const revised = useMemo(
    () =>
      resolveSalaryLines(
        hasBalancingLine(revisedLines) ? nextCtc : 0,
        revisedLines,
        structure.flags,
      ),
    [revisedLines, nextCtc, structure.flags],
  )

  const ctcChange = revised.totals.ctc - currentCtc
  const ctcChangePct = currentCtc > 0 ? Math.round((ctcChange / currentCtc) * 1000) / 10 : 0

  async function apply() {
    setError(null)
    if (!effectiveFrom) return setError('Pick the date the new salary starts from')
    if (effectiveFrom <= structure.effectiveFrom) {
      return setError(
        `Pick a date after the current salary started (${formatDate(structure.effectiveFrom)})`,
      )
    }
    if (nextCtc <= 0) return setError('Enter the new CTC')
    if (revised.error) return setError(revised.error)
    try {
      await createVersion({
        ...structureSaveBody({
          monthlyCtc: hasBalancingLine(revisedLines) ? nextCtc : revised.totals.ctc,
          effectiveFrom,
          flags: structure.flags,
          lines: revisedLines,
          defaultPayCycleDay: structure.defaultPayCycleDay,
          reason,
          notes: note.trim() || null,
        }),
        employeeId: structure.employeeId,
      }).unwrap()
      onSaved(`Salary revised from ${formatDate(effectiveFrom)}.`)
    } catch (cause) {
      setError(getApiErrorMessage(cause, 'Could not save the revision.'))
    }
  }

  function chooseMode(next: ReviseMode) {
    if (next === 'manual') {
      onEditManually({ effectiveFrom, reason, monthlyCtc: nextCtc, lines: revisedLines })
      return
    }
    if (next === 'ctc' && !ctcInput) setCtcInput(String(nextCtc))
    setMode(next)
  }

  return (
    <PayrollDialogRoot open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <PayrollDialogPortal>
        <PayrollDialogOverlay />
        <PayrollDialogContent size="lg" className="flex max-h-[min(92vh,760px)] flex-col p-0">
          <PayrollDialogHeader
            title="Revise salary"
            description={`${employee.name} · ${employee.employeeCode} · ${employee.department}`}
          />
          <PayrollDialogBody>
            <div className="grid gap-5 lg:grid-cols-[16rem_minmax(0,1fr)]">
              <div className="space-y-4">
                <fieldset className="space-y-1.5">
                  <legend className="text-xs font-semibold text-hrms-navy">How do you want to revise?</legend>
                  <div className="grid grid-cols-3 gap-1.5">
                    {MODES.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        aria-pressed={mode === m.id}
                        onClick={() => chooseMode(m.id)}
                        className={cn(
                          'rounded-xl border px-2 py-2 text-xs font-semibold leading-tight focus-visible:ring-2 focus-visible:ring-hrms-focus',
                          mode === m.id
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                            : 'border-hrms-border text-hrms-navy hover:bg-hrms-muted-bg',
                        )}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </fieldset>
                {mode === 'percent' ? (
                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-hrms-navy">Increment</span>
                    <div className="relative">
                      <input
                        type="number"
                        step={0.5}
                        className={cn(FIELD_INPUT, 'pr-8')}
                        value={percentInput}
                        onChange={(event) => setPercentInput(event.target.value)}
                      />
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-hrms-text-muted">
                        %
                      </span>
                    </div>
                  </label>
                ) : (
                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-hrms-navy">New monthly CTC</span>
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-hrms-text-muted">
                        ₹
                      </span>
                      <input
                        type="number"
                        min={0}
                        step={100}
                        className={cn(FIELD_INPUT, 'pl-7')}
                        value={ctcInput}
                        onChange={(event) => setCtcInput(event.target.value)}
                      />
                    </div>
                  </label>
                )}
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-hrms-navy">Effective from</span>
                  <input
                    type="date"
                    className={FIELD_INPUT}
                    value={effectiveFrom}
                    min={structure.effectiveFrom}
                    onChange={(event) => setEffectiveFrom(event.target.value)}
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-hrms-navy">Reason</span>
                  <select
                    className={PAYROLL_DIALOG_SELECT}
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                  >
                    {SALARY_REVISION_REASONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-hrms-navy">Note (optional)</span>
                  <Textarea
                    rows={3}
                    maxLength={500}
                    placeholder="Add a note for the revision history."
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                  />
                </label>
              </div>

              <div className="min-w-0 space-y-3">
                <ComparisonTable
                  current={current.lines}
                  revised={revised.lines}
                  totals={[
                    { label: 'Gross salary', current: current.totals.gross, revised: revised.totals.gross },
                    {
                      label: 'CTC',
                      current: currentCtc,
                      revised: revised.totals.ctc,
                      suffix: ctcChange !== 0 ? ` · ${ctcChangePct}%` : '',
                    },
                    { label: 'In-hand salary', current: current.totals.inHand, revised: revised.totals.inHand },
                  ]}
                />
                <p className="flex gap-2 rounded-xl border border-emerald-100 bg-emerald-50 px-3 py-2.5 text-xs text-emerald-900">
                  <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                  Payroll before {formatDate(effectiveFrom)} keeps using the current structure. The
                  revised structure starts from the effective date. Percentages and the balancing
                  figure recalculate automatically.
                </p>
                {error || revised.error ? (
                  <p role="alert" className="text-sm font-medium text-hrms-danger">
                    {error ?? revised.error}
                  </p>
                ) : null}
              </div>
            </div>
          </PayrollDialogBody>
          <PayrollDialogFooter className="flex items-center justify-between gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="button" className="gap-1.5" disabled={isLoading} onClick={() => void apply()}>
              <Check className="h-4 w-4" aria-hidden />
              Apply revision
            </Button>
          </PayrollDialogFooter>
          <PayrollDialogCloseButton />
        </PayrollDialogContent>
      </PayrollDialogPortal>
    </PayrollDialogRoot>
  )
}

function signed(amount: number) {
  if (amount === 0) return formatCurrency(0)
  return `${amount > 0 ? '+' : '−'}${formatCurrency(Math.abs(amount))}`
}

function ComparisonTable({
  current,
  revised,
  totals,
}: {
  current: ResolvedLine[]
  revised: ResolvedLine[]
  totals: Array<{ label: string; current: number; revised: number; suffix?: string }>
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-hrms-border">
      <table className="w-full text-left text-sm">
        <thead className="bg-hrms-muted-bg text-xs uppercase tracking-wide text-hrms-text-secondary">
          <tr>
            <th className="px-3 py-2.5 font-semibold">Component</th>
            <th className="px-3 py-2.5 text-right font-semibold">Current</th>
            <th className="px-3 py-2.5 text-right font-semibold">Revised</th>
            <th className="px-3 py-2.5 text-right font-semibold">Change</th>
          </tr>
        </thead>
        <tbody>
          {revised.map((line) => {
            const before = current.find((l) => l.componentId === line.componentId)?.monthly ?? 0
            const diff = line.monthly - before
            return (
              <tr key={line.componentId} className="border-t border-hrms-border/60">
                <td className="px-3 py-2 text-hrms-navy">{lineLabel(line)}</td>
                <td className="px-3 py-2 text-right tabular-nums text-hrms-text-secondary">
                  {formatCurrency(before)}
                </td>
                <td className="px-3 py-2 text-right font-semibold tabular-nums text-hrms-navy">
                  {formatCurrency(line.monthly)}
                </td>
                <td
                  className={cn(
                    'px-3 py-2 text-right font-semibold tabular-nums',
                    diff >= 0 ? 'text-emerald-700' : 'text-hrms-danger',
                  )}
                >
                  {signed(diff)}
                </td>
              </tr>
            )
          })}
          {totals.map((row) => {
            const diff = row.revised - row.current
            return (
              <tr key={row.label} className="border-t border-hrms-border/60 bg-hrms-muted-bg/50 font-semibold">
                <td className="px-3 py-2 text-hrms-navy">{row.label}</td>
                <td className="px-3 py-2 text-right tabular-nums text-hrms-text-secondary">
                  {formatCurrency(row.current)}
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-hrms-navy">
                  {formatCurrency(row.revised)}
                </td>
                <td
                  className={cn(
                    'px-3 py-2 text-right tabular-nums',
                    diff >= 0 ? 'text-emerald-700' : 'text-hrms-danger',
                  )}
                >
                  {signed(diff)}
                  {row.suffix ?? ''}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

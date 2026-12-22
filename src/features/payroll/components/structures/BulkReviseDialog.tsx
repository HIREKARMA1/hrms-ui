/**
 * Apply the same increment % to many employees; each gets a new version from the effective date.
 */

import { Check, Search } from 'lucide-react'
import { useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { cn } from '@/lib/utils'
import { getApiErrorMessage } from '@/services/api/errors'

import { useBulkReviseSalariesMutation } from '../../api/payrollApi'
import { SALARY_REVISION_REASONS } from '../../constants/salaryTemplates'
import type { SalaryStructureEmployeeRow } from '../../hooks/useSalaryStructuresFilters'
import { formatCurrency } from '../../utils/formatCurrency'
import { formatDate } from '../../utils/formatDate'
import { firstOfNextMonth } from '../../utils/salaryDates'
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

const FIELD_INPUT =
  'h-10 w-full rounded-xl border border-hrms-border bg-white px-3 text-sm text-hrms-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hrms-focus'

type BulkReviseDialogProps = {
  rows: SalaryStructureEmployeeRow[]
  onClose: () => void
  onDone: (message: string) => void
}

export function BulkReviseDialog({ rows, onClose, onDone }: BulkReviseDialogProps) {
  const configured = useMemo(() => rows.filter((r) => r.configured), [rows])
  const [bulkRevise, { isLoading }] = useBulkReviseSalariesMutation()
  const [selected, setSelected] = useState<Set<string>>(() => new Set())
  const [query, setQuery] = useState('')
  const [percentInput, setPercentInput] = useState('10')
  const [effectiveFrom, setEffectiveFrom] = useState(firstOfNextMonth())
  const [reason, setReason] = useState<string>(SALARY_REVISION_REASONS[0])
  const [error, setError] = useState<string | null>(null)

  const percent = Number(percentInput) || 0
  const visible = configured.filter((r) => {
    const q = query.trim().toLowerCase()
    return (
      !q || r.employee.name.toLowerCase().includes(q) || r.employee.employeeCode.toLowerCase().includes(q)
    )
  })
  const allVisibleSelected = visible.length > 0 && visible.every((r) => selected.has(r.employee.id))
  const selectedRows = configured.filter((r) => selected.has(r.employee.id))
  const before = selectedRows.reduce((s, r) => s + r.ctc, 0)
  const after = selectedRows.reduce((s, r) => s + Math.round(r.ctc * (1 + percent / 100)), 0)

  function toggle(id: string, on: boolean) {
    setSelected((current) => {
      const next = new Set(current)
      if (on) next.add(id)
      else next.delete(id)
      return next
    })
  }

  function toggleAll(on: boolean) {
    setSelected((current) => {
      const next = new Set(current)
      for (const r of visible) {
        if (on) next.add(r.employee.id)
        else next.delete(r.employee.id)
      }
      return next
    })
  }

  async function apply() {
    setError(null)
    if (!selected.size) return setError('Pick at least one employee')
    if (!percentInput || percent === 0) return setError('Enter the increment %')
    if (!effectiveFrom) return setError('Pick the effective date')
    try {
      const result = await bulkRevise({
        employeeIds: [...selected],
        incrementPercent: percent,
        effectiveFrom,
        reason,
      }).unwrap()
      const skipped = result.skipped.length
      onDone(
        `Revised ${result.revised.length} salar${result.revised.length === 1 ? 'y' : 'ies'} from ${formatDate(effectiveFrom)}.` +
          (skipped ? ` Skipped ${skipped}: ${result.skipped.map((s) => s.reason).join('; ')}` : ''),
      )
    } catch (cause) {
      setError(getApiErrorMessage(cause, 'Could not apply the revision.'))
    }
  }

  return (
    <PayrollDialogRoot open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <PayrollDialogPortal>
        <PayrollDialogOverlay />
        <PayrollDialogContent size="md" className="flex max-h-[min(92vh,760px)] flex-col p-0">
          <PayrollDialogHeader
            title="Bulk revise"
            description="Give several employees the same increment. Each gets a new version; past versions are kept."
          />
          <PayrollDialogBody>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="space-y-1.5">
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
              <label className="space-y-1.5">
                <span className="text-xs font-semibold text-hrms-navy">Effective from</span>
                <input
                  type="date"
                  className={FIELD_INPUT}
                  value={effectiveFrom}
                  onChange={(event) => setEffectiveFrom(event.target.value)}
                />
              </label>
              <label className="space-y-1.5">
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
            </div>

            <div className="rounded-xl border border-hrms-border">
              <div className="flex items-center gap-3 border-b border-hrms-border px-3 py-2">
                <Checkbox
                  checked={allVisibleSelected}
                  onCheckedChange={(checked) => toggleAll(checked === true)}
                  aria-label="Select all shown employees"
                />
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-hrms-text-muted"
                    aria-hidden
                  />
                  <input
                    className="h-9 w-full rounded-lg border border-hrms-border pl-8 pr-2 text-sm"
                    placeholder="Search by name or code"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                  />
                </div>
                <span className="text-xs text-hrms-text-secondary">{selected.size} selected</span>
              </div>
              <ul className="max-h-72 divide-y divide-hrms-border/60 overflow-y-auto">
                {visible.length === 0 ? (
                  <li className="px-3 py-6 text-center text-sm text-hrms-text-secondary">
                    No configured employees match.
                  </li>
                ) : (
                  visible.map((row) => (
                    <li key={row.employee.id}>
                      <label className="flex cursor-pointer items-center gap-3 px-3 py-2 text-sm hover:bg-hrms-muted-bg/60">
                        <Checkbox
                          checked={selected.has(row.employee.id)}
                          onCheckedChange={(checked) => toggle(row.employee.id, checked === true)}
                        />
                        <span className="w-20 text-hrms-text-secondary">{row.employee.employeeCode}</span>
                        <span className="flex-1 font-medium text-hrms-navy">{row.employee.name}</span>
                        <span className="tabular-nums text-hrms-text-secondary">{formatCurrency(row.ctc)}</span>
                        <span className="w-24 text-right font-semibold tabular-nums text-emerald-700">
                          {formatCurrency(Math.round(row.ctc * (1 + percent / 100)))}
                        </span>
                      </label>
                    </li>
                  ))
                )}
              </ul>
            </div>
            {selected.size ? (
              <p className="text-sm text-hrms-text-secondary">
                Monthly CTC for the selected employees goes from{' '}
                <span className="font-semibold text-hrms-navy">{formatCurrency(before)}</span> to{' '}
                <span className="font-semibold text-emerald-700">{formatCurrency(after)}</span> from{' '}
                {formatDate(effectiveFrom)}.
              </p>
            ) : null}
            {error ? (
              <p role="alert" className="text-sm font-medium text-hrms-danger">
                {error}
              </p>
            ) : null}
          </PayrollDialogBody>
          <PayrollDialogFooter className="flex items-center justify-between gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="button" className="gap-1.5" disabled={isLoading} onClick={() => void apply()}>
              <Check className="h-4 w-4" aria-hidden />
              Apply to {selected.size || 0} employee{selected.size === 1 ? '' : 's'}
            </Button>
          </PayrollDialogFooter>
          <PayrollDialogCloseButton />
        </PayrollDialogContent>
      </PayrollDialogPortal>
    </PayrollDialogRoot>
  )
}

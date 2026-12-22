/**
 * New / edit bonus run: name, type, payout month, calculation (Fixed, % of Basic,
 * % of Gross), scope (All, Department, Pick) and a per-employee table with a
 * running total. Employees without a salary are greyed out.
 */

import { useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import { getApiErrorMessage } from '@/services/api/errors'

import { usePreviewBonusRunQuery, useSaveBonusRunMutation } from '../../api/payrollApi'
import type { BonusCalcMode, BonusRunDto, BonusScope } from '../../types/variablePay'
import { formatCurrency } from '../../utils/formatCurrency'
import { formatMonth } from '../../utils/formatMonth'
import {
  BONUS_CALC_LABEL,
  BONUS_SCOPE_LABEL,
  BONUS_TYPES,
  bonusFor,
  bonusSelection,
  defaultBonusSelection,
  inBonusScope,
  monthParts,
} from '../../utils/variablePayView'
import { Notice, RecordDialog } from '../employeePayroll/RecordDialog'
import { PAYROLL_DIALOG_SELECT } from '../shared/payrollUi'

type Props = {
  payrollMonth: string
  run?: BonusRunDto | null
  onClose: () => void
  showToast: (message: string) => void
}

const FIELD_LABEL = 'text-xs font-semibold text-hrms-navy'
const CALC_MODES: BonusCalcMode[] = ['FIXED', 'PERCENT_BASIC', 'PERCENT_GROSS']
const SCOPES: BonusScope[] = ['ALL', 'DEPARTMENT', 'PICK']

function Segmented<T extends string>({
  id,
  options,
  value,
  label,
  onChange,
}: {
  id: string
  options: T[]
  value: T
  label: (v: T) => string
  onChange: (v: T) => void
}) {
  return (
    <div id={id} role="radiogroup" className="mt-1.5 inline-flex max-w-full gap-1 rounded-xl bg-hrms-muted-bg p-1">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          role="radio"
          aria-checked={value === option}
          onClick={() => onChange(option)}
          className={cn(
            'rounded-lg px-3 py-1.5 text-sm font-medium whitespace-nowrap',
            value === option
              ? 'bg-white font-semibold text-hrms-primary shadow-sm'
              : 'text-hrms-text-secondary hover:text-hrms-navy',
          )}
        >
          {label(option)}
        </button>
      ))}
    </div>
  )
}

export function BonusRunDialog({ payrollMonth, run, onClose, showToast }: Props) {
  const [name, setName] = useState(run?.name ?? '')
  const [bonusType, setBonusType] = useState(run?.bonusType ?? BONUS_TYPES[0])
  const [payoutMonth, setPayoutMonth] = useState(run?.payoutMonth ?? payrollMonth)
  const [calcMode, setCalcMode] = useState<BonusCalcMode>(run?.calcMode ?? 'FIXED')
  const [valueText, setValueText] = useState(run ? String(run.value) : '')
  const [scope, setScope] = useState<BonusScope>(run?.scope ?? 'ALL')
  const [departmentId, setDepartmentId] = useState(run?.departmentId ?? '')
  const [included, setIncluded] = useState<Set<string> | null>(
    run ? new Set(run.employeeIds) : null,
  )
  const [search, setSearch] = useState('')
  const [save, saveState] = useSaveBonusRunMutation()

  const { year, month } = monthParts(payoutMonth || payrollMonth)
  const preview = usePreviewBonusRunQuery(
    { year, month, calcMode: 'FIXED', value: 0, scope: 'ALL' },
    { skip: !payoutMonth },
  )
  const value = Number(valueText) || 0

  const rows = useMemo(
    () =>
      (preview.data?.items ?? []).map((r) => ({
        ...r,
        bonus: r.eligible ? bonusFor(calcMode, value, r.basic, r.gross) : 0,
      })),
    [preview.data, calcMode, value],
  )
  const departments = useMemo(() => {
    const map = new Map<string, string>()
    for (const r of rows) if (r.departmentId) map.set(r.departmentId, r.department ?? 'Department')
    return [...map.entries()].sort((a, b) => a[1].localeCompare(b[1]))
  }, [rows])

  const selected = useMemo(
    () => included ?? defaultBonusSelection(rows, scope, departmentId),
    [included, rows, scope, departmentId],
  )
  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase()
    return rows.filter(
      (r) =>
        (scope === 'PICK' || inBonusScope(r, scope, departmentId)) &&
        (!needle || `${r.name} ${r.employeeCode}`.toLowerCase().includes(needle)),
    )
  }, [rows, scope, departmentId, search])
  const totals = bonusSelection(rows, selected)
  const ineligibleInScope = visible.filter((r) => !r.eligible).length

  function toggle(id: string) {
    const next = new Set(selected)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setIncluded(next)
  }

  function changeScope(next: BonusScope) {
    setScope(next)
    setIncluded(null)
  }

  const valid =
    name.trim().length > 0 &&
    Boolean(payoutMonth) &&
    value > 0 &&
    totals.count > 0 &&
    (scope !== 'DEPARTMENT' || Boolean(departmentId))

  async function submit(submitNow: boolean) {
    if (!valid) return
    const employeeIds = rows
      .filter((r) => r.eligible && r.bonus > 0 && selected.has(r.employeeId))
      .map((r) => r.employeeId)
    try {
      const result = await save({
        id: run?.id,
        name: name.trim(),
        bonusType,
        year,
        month,
        calcMode,
        value,
        scope,
        departmentId: scope === 'DEPARTMENT' ? departmentId : null,
        employeeIds,
        submit: submitNow,
      }).unwrap()
      showToast(
        submitNow
          ? `Bonus run sent for approval · ${result.employees} employee(s) · ${formatCurrency(result.total)}.`
          : `Bonus run saved as draft · ${formatCurrency(result.total)}.`,
      )
      onClose()
    } catch (error) {
      showToast(getApiErrorMessage(error, 'Could not save the bonus run.'))
    }
  }

  const busy = saveState.isLoading

  return (
    <RecordDialog
      title={run ? 'Edit bonus run' : 'New bonus run'}
      description="Approved bonuses are added to the payout month salary as Other earning."
      size="lg"
      onClose={onClose}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-hrms-text-secondary">
            <span className="font-semibold text-hrms-navy tabular-nums">{totals.count}</span> employee(s) ·
            total{' '}
            <span className="font-semibold text-hrms-navy tabular-nums">{formatCurrency(totals.total)}</span>
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="button" variant="outline" disabled={!valid || busy} onClick={() => void submit(false)}>
              Save draft
            </Button>
            <Button type="button" disabled={!valid || busy} onClick={() => void submit(true)}>
              {busy ? 'Saving…' : 'Submit for approval'}
            </Button>
          </div>
        </div>
      }
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <Label htmlFor="bonus-name" className={FIELD_LABEL}>
            Run name
          </Label>
          <Input
            id="bonus-name"
            className="mt-1.5"
            maxLength={120}
            placeholder="e.g. Diwali bonus 2026"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="bonus-type" className={FIELD_LABEL}>
            Bonus type
          </Label>
          <select
            id="bonus-type"
            className={`mt-1.5 ${PAYROLL_DIALOG_SELECT}`}
            value={bonusType}
            onChange={(e) => setBonusType(e.target.value)}
          >
            {[...new Set([...BONUS_TYPES, bonusType])].map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
        <div>
          <Label htmlFor="bonus-month" className={FIELD_LABEL}>
            Payout month
          </Label>
          <Input
            id="bonus-month"
            type="month"
            className="mt-1.5"
            value={payoutMonth}
            onChange={(e) => setPayoutMonth(e.target.value)}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <div>
          <Label htmlFor="bonus-calc" className={FIELD_LABEL}>
            Calculation
          </Label>
          <Segmented
            id="bonus-calc"
            options={CALC_MODES}
            value={calcMode}
            label={(m) => BONUS_CALC_LABEL[m]}
            onChange={setCalcMode}
          />
        </div>
        <div className="w-40">
          <Label htmlFor="bonus-value" className={FIELD_LABEL}>
            {calcMode === 'FIXED' ? 'Amount (₹)' : 'Percent (%)'}
          </Label>
          <Input
            id="bonus-value"
            className="mt-1.5"
            inputMode="decimal"
            placeholder={calcMode === 'FIXED' ? '5000' : '10'}
            value={valueText}
            onChange={(e) => setValueText(e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="bonus-scope" className={FIELD_LABEL}>
            Who is included
          </Label>
          <Segmented
            id="bonus-scope"
            options={SCOPES}
            value={scope}
            label={(s) => BONUS_SCOPE_LABEL[s]}
            onChange={changeScope}
          />
        </div>
        {scope === 'DEPARTMENT' ? (
          <div className="min-w-48">
            <Label htmlFor="bonus-dept" className={FIELD_LABEL}>
              Department
            </Label>
            <select
              id="bonus-dept"
              className={`mt-1.5 ${PAYROLL_DIALOG_SELECT}`}
              value={departmentId}
              onChange={(e) => {
                setDepartmentId(e.target.value)
                setIncluded(null)
              }}
            >
              <option value="">Select department</option>
              {departments.map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold text-hrms-navy">
          Employees{scope === 'PICK' ? ' · tick the people to include' : ''}
        </p>
        <Input
          aria-label="Search employees"
          className="h-9 max-w-60"
          placeholder="Search name or code"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="max-h-80 overflow-y-auto rounded-xl border border-hrms-border">
        <table className="w-full text-left text-sm">
          <thead className="sticky top-0 bg-hrms-muted-bg text-[11px] font-semibold tracking-wide text-hrms-text-secondary uppercase">
            <tr>
              <th className="w-10 px-3 py-2">
                <span className="sr-only">Include</span>
              </th>
              <th className="px-3 py-2">Employee</th>
              <th className="px-3 py-2">Department</th>
              <th className="px-3 py-2 text-right">
                {calcMode === 'PERCENT_GROSS' ? 'Gross' : 'Basic'}
              </th>
              <th className="px-3 py-2 text-right">Bonus</th>
            </tr>
          </thead>
          <tbody>
            {preview.isLoading ? (
              <tr>
                <td colSpan={5} className="px-3 py-6 text-center text-hrms-text-secondary">
                  Loading employees…
                </td>
              </tr>
            ) : visible.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-3 py-6 text-center text-hrms-text-secondary">
                  {scope === 'DEPARTMENT' && !departmentId ? 'Select a department.' : 'No employees match.'}
                </td>
              </tr>
            ) : (
              visible.map((r) => {
                const checked = r.eligible && selected.has(r.employeeId)
                const base = calcMode === 'PERCENT_GROSS' ? r.gross : r.basic
                return (
                  <tr
                    key={r.employeeId}
                    className={cn('border-t border-hrms-border/60', !r.eligible && 'bg-slate-50 text-hrms-text-muted')}
                  >
                    <td className="px-3 py-2">
                      <input
                        type="checkbox"
                        aria-label={`Include ${r.name}`}
                        className="h-4 w-4 accent-hrms-primary"
                        disabled={!r.eligible}
                        checked={checked}
                        onChange={() => toggle(r.employeeId)}
                      />
                    </td>
                    <td className="px-3 py-2">
                      <p className={cn('font-medium', r.eligible ? 'text-hrms-navy' : 'text-hrms-text-muted')}>
                        {r.name}
                      </p>
                      <p className="text-xs text-hrms-text-muted">{r.employeeCode}</p>
                    </td>
                    <td className="px-3 py-2 text-hrms-text-secondary">{r.department ?? '—'}</td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {r.eligible && base != null ? formatCurrency(base) : '—'}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {r.eligible ? (
                        <span className={checked ? 'font-semibold text-hrms-navy' : 'text-hrms-text-muted'}>
                          {formatCurrency(checked ? r.bonus : 0)}
                        </span>
                      ) : (
                        <span className="text-xs italic">Set salary first</span>
                      )}
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
          <tfoot className="sticky bottom-0 bg-white">
            <tr className="border-t border-hrms-border font-semibold text-hrms-navy">
              <td colSpan={4} className="px-3 py-2 text-right">
                Running total · {totals.count} employee(s)
              </td>
              <td className="px-3 py-2 text-right tabular-nums">{formatCurrency(totals.total)}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      {ineligibleInScope > 0 ? (
        <Notice tone="warning">
          {ineligibleInScope} employee(s) have no salary in effect for{' '}
          {formatMonth(payoutMonth || payrollMonth)} and are left out. Set their salary first.
        </Notice>
      ) : null}
    </RecordDialog>
  )
}

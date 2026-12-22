/**
 * Add or edit one salary component in the master list (type, rule, default, slabs, flags).
 */

import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { getApiErrorMessage } from '@/services/api/errors'

import {
  useCreateSalaryComponentMutation,
  useUpdateSalaryComponentMutation,
  type SalaryComponentDto,
} from '../../api/payrollApi'
import { SALARY_CALC_RULE_LABELS, SALARY_LINE_TYPE_LABELS } from '../../constants/salaryTemplates'
import type { SalaryCalcRule, SalaryLineType, SalarySlab } from '../../types/salaryStructure'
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
  'h-10 w-full rounded-xl border border-hrms-border bg-white px-3 text-sm text-hrms-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hrms-focus disabled:bg-hrms-muted-bg'

function rulesForType(type: SalaryLineType): SalaryCalcRule[] {
  if (type === 'EARNING') return ['FIXED', 'PERCENT_OF', 'BALANCING']
  if (type === 'DEDUCTION') return ['FIXED', 'PERCENT_OF', 'SLAB']
  return ['FIXED', 'PERCENT_OF']
}

type SalaryComponentDialogProps = {
  component: SalaryComponentDto | null
  onClose: () => void
  onSaved: (message: string) => void
}

export function SalaryComponentDialog({ component, onClose, onSaved }: SalaryComponentDialogProps) {
  const [createComponent, createState] = useCreateSalaryComponentMutation()
  const [updateComponent, updateState] = useUpdateSalaryComponentMutation()
  const [name, setName] = useState(component?.name ?? '')
  const [type, setType] = useState<SalaryLineType>(component?.type ?? 'EARNING')
  const [calcMode, setCalcMode] = useState<SalaryCalcRule>(component?.calcMode ?? 'FIXED')
  const [percentInput, setPercentInput] = useState(
    component?.defaultPercent != null ? String(Number(component.defaultPercent)) : '',
  )
  const [slabs, setSlabs] = useState<SalarySlab[]>(
    component?.slabs?.length ? component.slabs : [{ upTo: null, amount: 0 }],
  )
  const [isTaxable, setIsTaxable] = useState(component?.isTaxable ?? true)
  const [isPfWage, setIsPfWage] = useState(component?.isPfWage ?? false)
  const [isEsiWage, setIsEsiWage] = useState(component?.isEsiWage ?? false)
  const [error, setError] = useState<string | null>(null)
  const saving = createState.isLoading || updateState.isLoading

  function changeType(next: SalaryLineType) {
    setType(next)
    if (!rulesForType(next).includes(calcMode)) setCalcMode('FIXED')
  }

  async function save() {
    setError(null)
    if (!name.trim()) return setError('Enter a component name')
    const percent = Number(percentInput)
    if (calcMode === 'PERCENT_OF' && (!percentInput || percent < 0 || percent > 100)) {
      return setError('Enter a default % between 0 and 100')
    }
    const body = {
      name: name.trim(),
      type,
      calcMode,
      percentOfCode: calcMode === 'PERCENT_OF' ? 'BASIC' : null,
      defaultPercent: calcMode === 'PERCENT_OF' ? percent : null,
      slabs: calcMode === 'SLAB' ? slabs : null,
      isTaxable,
      isPfWage,
      isEsiWage,
    }
    try {
      if (component) {
        await updateComponent({ id: component.id, body }).unwrap()
        onSaved(`${body.name} updated.`)
      } else {
        await createComponent({ ...body, code: body.name, sortOrder: type === 'EARNING' ? 60 : 300 }).unwrap()
        onSaved(`${body.name} added.`)
      }
    } catch (cause) {
      setError(getApiErrorMessage(cause, 'Could not save the component.'))
    }
  }

  return (
    <PayrollDialogRoot open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <PayrollDialogPortal>
        <PayrollDialogOverlay />
        <PayrollDialogContent size="sm" className="flex max-h-[min(92vh,720px)] flex-col p-0">
          <PayrollDialogHeader
            title={component ? `Edit ${component.name}` : 'Add component'}
            description="Set the type and rule once; employees only carry the values."
          />
          <PayrollDialogBody>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-hrms-navy">Name</span>
              <input
                className={FIELD_INPUT}
                value={name}
                maxLength={120}
                placeholder="e.g. Medical allowance"
                onChange={(event) => setName(event.target.value)}
              />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1.5">
                <span className="text-xs font-semibold text-hrms-navy">Type</span>
                <select
                  className={PAYROLL_DIALOG_SELECT}
                  value={type}
                  disabled={Boolean(component?.isSystem)}
                  onChange={(event) => changeType(event.target.value as SalaryLineType)}
                >
                  {(Object.keys(SALARY_LINE_TYPE_LABELS) as SalaryLineType[]).map((t) => (
                    <option key={t} value={t}>
                      {t === 'EMPLOYER' ? 'Employer contribution' : SALARY_LINE_TYPE_LABELS[t]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1.5">
                <span className="text-xs font-semibold text-hrms-navy">Calculation</span>
                <select
                  className={PAYROLL_DIALOG_SELECT}
                  value={calcMode}
                  onChange={(event) => setCalcMode(event.target.value as SalaryCalcRule)}
                >
                  {rulesForType(type).map((rule) => (
                    <option key={rule} value={rule}>
                      {SALARY_CALC_RULE_LABELS[rule]}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            {calcMode === 'PERCENT_OF' ? (
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-hrms-navy">Default % of Basic</span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  step={0.01}
                  className={FIELD_INPUT}
                  value={percentInput}
                  onChange={(event) => setPercentInput(event.target.value)}
                />
              </label>
            ) : null}
            {calcMode === 'BALANCING' ? (
              <p className="rounded-xl bg-hrms-muted-bg px-3 py-2 text-xs text-hrms-text-secondary">
                Takes whatever is left of the CTC after every other earning and employer contribution.
                Each salary can have only one balancing figure.
              </p>
            ) : null}
            {calcMode === 'SLAB' ? (
              <SlabEditor slabs={slabs} onChange={setSlabs} />
            ) : null}
            <div className="space-y-2 pt-1">
              <FlagRow label="Taxable" checked={isTaxable} onChange={setIsTaxable} />
              {type === 'EARNING' ? (
                <>
                  <FlagRow label="Included in PF wages" checked={isPfWage} onChange={setIsPfWage} />
                  <FlagRow label="Included in ESI wages" checked={isEsiWage} onChange={setIsEsiWage} />
                </>
              ) : null}
            </div>
            {error ? (
              <p role="alert" className="text-sm font-medium text-hrms-danger">
                {error}
              </p>
            ) : null}
          </PayrollDialogBody>
          <PayrollDialogFooter className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="button" disabled={saving} onClick={() => void save()}>
              {component ? 'Save changes' : 'Add component'}
            </Button>
          </PayrollDialogFooter>
          <PayrollDialogCloseButton />
        </PayrollDialogContent>
      </PayrollDialogPortal>
    </PayrollDialogRoot>
  )
}

function FlagRow({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: (value: boolean) => void
}) {
  return (
    <label className="flex items-center gap-2 text-sm text-hrms-navy">
      <Checkbox checked={checked} onCheckedChange={(value) => onChange(value === true)} />
      {label}
    </label>
  )
}

function SlabEditor({ slabs, onChange }: { slabs: SalarySlab[]; onChange: (next: SalarySlab[]) => void }) {
  function patch(index: number, next: Partial<SalarySlab>) {
    onChange(slabs.map((s, i) => (i === index ? { ...s, ...next } : s)))
  }
  return (
    <fieldset className="space-y-2">
      <legend className="text-xs font-semibold text-hrms-navy">Slabs (by monthly gross)</legend>
      {slabs.map((slab, index) => (
        <div key={index} className="flex items-center gap-2">
          <span className="w-16 text-xs text-hrms-text-secondary">Gross up to</span>
          <input
            type="number"
            min={0}
            aria-label={`Slab ${index + 1} gross limit`}
            className={FIELD_INPUT}
            placeholder="No limit"
            value={slab.upTo ?? ''}
            onChange={(event) =>
              patch(index, { upTo: event.target.value === '' ? null : Number(event.target.value) })
            }
          />
          <span className="text-xs text-hrms-text-secondary">→ ₹</span>
          <input
            type="number"
            min={0}
            aria-label={`Slab ${index + 1} amount`}
            className={FIELD_INPUT}
            value={slab.amount}
            onChange={(event) => patch(index, { amount: Number(event.target.value) || 0 })}
          />
          <button
            type="button"
            className="rounded-md p-1.5 text-hrms-text-muted hover:text-hrms-danger disabled:opacity-40"
            aria-label={`Remove slab ${index + 1}`}
            disabled={slabs.length === 1}
            onClick={() => onChange(slabs.filter((_, i) => i !== index))}
          >
            <Trash2 className="h-4 w-4" aria-hidden />
          </button>
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="gap-1"
        onClick={() => onChange([...slabs, { upTo: null, amount: 0 }])}
      >
        <Plus className="h-3.5 w-3.5" aria-hidden />
        Add slab
      </Button>
    </fieldset>
  )
}

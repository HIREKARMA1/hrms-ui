/**
 * Configure an employee's salary: CTC, effective date, template, component lines,
 * live summary and statutory switches. Second tab shows the revision history.
 */

import { Check } from 'lucide-react'
import { useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { getApiErrorMessage } from '@/services/api/errors'

import {
  useCreateSalaryVersionMutation,
  useListSalaryComponentsQuery,
  useUpdateSalaryVersionMutation,
} from '../../api/payrollApi'
import { SALARY_REVISION_REASONS, SALARY_TEMPLATES } from '../../constants/salaryTemplates'
import type {
  SalaryStructure,
  SalaryStructureFlags,
  StructureLine,
} from '../../types/salaryStructure'
import { formatDate } from '../../utils/formatDate'
import { structureSaveBody, templateDraft } from '../../utils/mapSalaryVersion'
import { firstOfThisMonth } from '../../utils/salaryDates'
import { hasBalancingLine, resolveSalaryLines } from '../../utils/salaryLineCalc'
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
import { RevisionHistoryTab } from './RevisionHistoryTab'
import { SalarySummaryCard } from './SalarySummaryCard'
import { StructureComponentsTable } from './StructureComponentsTable'

/** new = first salary · edit = current version · version = new version (manual revision). */
export type ConfigureMode = 'new' | 'edit' | 'version'
export type ConfigureTab = 'Structure' | 'Revision history'

export type ConfigurePreset = {
  effectiveFrom?: string
  reason?: string
  monthlyCtc?: number
  lines?: StructureLine[]
}

type ConfigureStructureDialogProps = {
  employee: { id: string; name: string; employeeCode: string; department: string }
  structure: SalaryStructure | null
  mode: ConfigureMode
  initialTab?: ConfigureTab
  preset?: ConfigurePreset
  onClose: () => void
  onSaved: (message: string) => void
  onRevise: () => void
}

const FIELD_INPUT =
  'h-10 w-full rounded-xl border border-hrms-border bg-white px-3 text-sm text-hrms-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hrms-focus'

export function ConfigureStructureDialog({
  employee,
  structure,
  mode,
  initialTab = 'Structure',
  preset,
  onClose,
  onSaved,
  onRevise,
}: ConfigureStructureDialogProps) {
  const { data: catalogData } = useListSalaryComponentsQuery({ activeOnly: true })
  const catalog = useMemo(() => catalogData?.items ?? [], [catalogData])
  const [createVersion, createState] = useCreateSalaryVersionMutation()
  const [updateVersion, updateState] = useUpdateSalaryVersionMutation()

  const existingLines = preset?.lines ?? (structure?.lines?.length ? structure.lines : null)
  const [tab, setTab] = useState<ConfigureTab>(mode === 'new' ? 'Structure' : initialTab)
  const [ctcInput, setCtcInput] = useState(() => {
    const ctc = preset?.monthlyCtc ?? structure?.totals?.ctc ?? structure?.monthlyCtc ?? 0
    return ctc > 0 ? String(ctc) : ''
  })
  const [effectiveFrom, setEffectiveFrom] = useState(
    preset?.effectiveFrom ?? (mode === 'edit' && structure ? structure.effectiveFrom : firstOfThisMonth()),
  )
  const [templateId, setTemplateId] = useState(existingLines ? '' : SALARY_TEMPLATES[0].id)
  /** null = still following the template (re-derived when the CTC changes). */
  const [editedLines, setEditedLines] = useState<StructureLine[] | null>(existingLines)
  const [flags, setFlags] = useState<SalaryStructureFlags>(
    structure?.flags ?? {
      pfApplicable: SALARY_TEMPLATES[0].pf,
      esiApplicable: SALARY_TEMPLATES[0].esi,
      professionalTaxApplicable: SALARY_TEMPLATES[0].pt,
    },
  )
  const [reason, setReason] = useState(
    preset?.reason ?? (mode === 'edit' ? 'Correction' : mode === 'version' ? 'Annual increment' : ''),
  )
  const [error, setError] = useState<string | null>(null)

  const ctc = Number(ctcInput) || 0
  const lines = useMemo(
    () => editedLines ?? (templateId ? templateDraft(templateId, catalog, ctc).lines : []),
    [editedLines, templateId, catalog, ctc],
  )
  const result = useMemo(() => resolveSalaryLines(ctc, lines, flags), [ctc, lines, flags])
  const balancing = lines.find((l) => l.calcMode === 'BALANCING')
  const saving = createState.isLoading || updateState.isLoading

  function applyTemplate(id: string) {
    setTemplateId(id)
    if (!id) {
      setEditedLines(existingLines)
      if (structure) setFlags(structure.flags)
      return
    }
    setEditedLines(null)
    setFlags(templateDraft(id, catalog, ctc).flags)
  }

  async function save(kind: 'create' | 'update') {
    setError(null)
    if (!effectiveFrom) return setError('Pick the date this salary starts from')
    if (hasBalancingLine(lines) && ctc <= 0) return setError('Enter the monthly CTC')
    if (result.error) return setError(result.error)
    if (mode !== 'new' && !reason) return setError('Pick a reason')
    const body = structureSaveBody({
      monthlyCtc: hasBalancingLine(lines) ? ctc : result.totals.ctc,
      effectiveFrom,
      flags,
      lines,
      defaultPayCycleDay: structure?.defaultPayCycleDay,
      reason: mode === 'new' ? 'Initial structure' : reason,
    })
    try {
      if (kind === 'update' && structure) {
        await updateVersion({ id: structure.id, body }).unwrap()
        onSaved('Salary structure updated.')
      } else {
        await createVersion({ ...body, employeeId: employee.id }).unwrap()
        onSaved(mode === 'new' ? 'Salary saved.' : 'New salary version saved.')
      }
    } catch (cause) {
      setError(getApiErrorMessage(cause, 'Could not save the salary.'))
    }
  }

  const showHistory = mode !== 'new'

  return (
    <PayrollDialogRoot open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <PayrollDialogPortal>
        <PayrollDialogOverlay />
        <PayrollDialogContent size="lg" className="flex max-h-[min(92vh,820px)] flex-col p-0">
          <PayrollDialogHeader
            title={employee.name}
            description={`${employee.employeeCode} · ${employee.department}`}
          >
            {showHistory ? (
              <div role="tablist" aria-label="Salary sections" className="mt-3 flex gap-2">
                {(['Structure', 'Revision history'] as const).map((id) => (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={tab === id}
                    onClick={() => setTab(id)}
                    className={cn(
                      'rounded-lg px-3 py-1.5 text-sm font-medium focus-visible:ring-2 focus-visible:ring-hrms-focus',
                      tab === id
                        ? 'bg-emerald-50 text-emerald-800'
                        : 'text-hrms-text-secondary hover:text-hrms-navy',
                    )}
                  >
                    {id}
                  </button>
                ))}
              </div>
            ) : null}
          </PayrollDialogHeader>

          {tab === 'Structure' ? (
            <>
              <PayrollDialogBody>
                <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_17rem]">
                  <div className="min-w-0 space-y-4">
                    <div className="grid gap-3 sm:grid-cols-3">
                      <label className="space-y-1.5">
                        <span className="text-xs font-semibold text-hrms-navy">Monthly CTC</span>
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
                            placeholder="20,000"
                            onChange={(event) => setCtcInput(event.target.value)}
                          />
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
                        <span className="text-xs font-semibold text-hrms-navy">Start from template</span>
                        <select
                          className={PAYROLL_DIALOG_SELECT}
                          value={templateId}
                          onChange={(event) => applyTemplate(event.target.value)}
                        >
                          {existingLines ? <option value="">Keep current components</option> : null}
                          {SALARY_TEMPLATES.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.label}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>

                    <StructureComponentsTable
                      lines={result.lines}
                      flags={flags}
                      catalog={catalog}
                      onChange={(next) => setEditedLines(next)}
                    />
                    {balancing ? (
                      <p className="text-xs text-hrms-text-secondary">
                        {balancing.name} is the balancing figure: CTC minus every other earning and
                        employer contribution.
                      </p>
                    ) : null}
                    {mode !== 'new' ? (
                      <label className="block max-w-xs space-y-1.5">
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
                    ) : null}
                    {mode === 'version' ? (
                      <p className="rounded-xl border border-emerald-100 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                        Saved as a new version from {formatDate(effectiveFrom)}. Payroll before that
                        date keeps the current structure.
                      </p>
                    ) : null}
                    {error ? (
                      <p role="alert" className="text-sm font-medium text-hrms-danger">
                        {error}
                      </p>
                    ) : null}
                  </div>
                  <SalarySummaryCard totals={result.totals} flags={flags} onFlagsChange={setFlags} />
                </div>
              </PayrollDialogBody>
              <PayrollDialogFooter className="flex flex-wrap items-center justify-between gap-2">
                <Button type="button" variant="outline" onClick={onClose}>
                  Cancel
                </Button>
                <div className="flex flex-wrap gap-2">
                  {mode === 'edit' ? (
                    <Button
                      type="button"
                      variant="outline"
                      disabled={saving}
                      onClick={() => void save('create')}
                    >
                      Save as new version
                    </Button>
                  ) : null}
                  <Button
                    type="button"
                    className="gap-1.5"
                    disabled={saving}
                    onClick={() => void save(mode === 'edit' ? 'update' : 'create')}
                  >
                    <Check className="h-4 w-4" aria-hidden />
                    {mode === 'version' ? 'Save new version' : 'Save structure'}
                  </Button>
                </div>
              </PayrollDialogFooter>
            </>
          ) : (
            <>
              <PayrollDialogBody>
                <RevisionHistoryTab employeeId={employee.id} onRevise={onRevise} />
              </PayrollDialogBody>
              <PayrollDialogFooter className="flex justify-end">
                <Button type="button" onClick={onClose}>
                  Close
                </Button>
              </PayrollDialogFooter>
            </>
          )}
          <PayrollDialogCloseButton />
        </PayrollDialogContent>
      </PayrollDialogPortal>
    </PayrollDialogRoot>
  )
}

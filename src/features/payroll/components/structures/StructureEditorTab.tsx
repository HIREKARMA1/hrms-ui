/**
 * Structure component inputs, flags, and save with required reason.
 * Used in StructureDetailPanel Structure tab.
 */

import { Button } from '@/components/ui/button'
import { DatePicker } from '@/components/ui/date-picker'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

import { SALARY_COMPONENT_IDS, SALARY_COMPONENT_LABELS } from '../../constants/salaryComponents'
import type { PayrollSettings } from '../../types/payrollSettings'
import type { SalaryStructure } from '../../types/salaryStructure'
import { StructureLivePreview } from './StructureLivePreview'
import { StructureStatutoryFields } from './StructureStatutoryFields'
import type { ComputedPayroll } from '../../types/payroll'

type StructureEditorTabProps = {
  draft: SalaryStructure
  settings: PayrollSettings
  preview: ComputedPayroll
  reason: string
  onReasonChange: (value: string) => void
  onChange: (next: SalaryStructure) => void
  onSave: () => void
}

export function StructureEditorTab({
  draft,
  settings,
  preview,
  reason,
  onReasonChange,
  onChange,
  onSave,
}: StructureEditorTabProps) {
  function updateValue(id: (typeof SALARY_COMPONENT_IDS)[number], value: number) {
    onChange({
      ...draft,
      componentValues: { ...draft.componentValues, [id]: value },
    })
  }

  function updateFlag(key: keyof SalaryStructure['flags'], value: boolean) {
    onChange({ ...draft, flags: { ...draft.flags, [key]: value } })
  }

  return (
    <div className="space-y-5 text-sm">
      {SALARY_COMPONENT_IDS.map((id) => {
        const def = settings.salaryComponents.find((item) => item.id === id)
        return (
          <div key={id}>
            <Label htmlFor={`comp-${id}`}>
              {SALARY_COMPONENT_LABELS[id]}
              {def?.calculationType === 'percent_of_basic' ? ' (% of Basic)' : ''}
            </Label>
            <Input
              id={`comp-${id}`}
              type="number"
              value={draft.componentValues[id]}
              onChange={(event) => updateValue(id, Number(event.target.value))}
              className="mt-1"
            />
          </div>
        )
      })}
      <div className="space-y-2">
        {(['pfApplicable', 'esiApplicable', 'professionalTaxApplicable'] as const).map((key) => (
          <label key={key} className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={draft.flags[key]}
              onChange={(event) => updateFlag(key, event.target.checked)}
            />
            {key.replace('Applicable', ' applicable')}
          </label>
        ))}
      </div>
      <StructureStatutoryFields draft={draft} settings={settings} onChange={onChange} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="effective-from">Effective from</Label>
          <div className="mt-1">
            <DatePicker
              id="effective-from"
              value={draft.effectiveFrom}
              onChange={(next) => onChange({ ...draft, effectiveFrom: next })}
              placeholder="Effective from"
            />
          </div>
        </div>
        <div>
          <Label>Salary pay cycle day</Label>
          <Select
            value={String(draft.defaultPayCycleDay ?? 20)}
            onValueChange={(value) =>
              onChange({
                ...draft,
                defaultPayCycleDay: Number(value) as 10 | 20,
              })
            }
          >
            <SelectTrigger className="mt-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="10">10th of month</SelectItem>
              <SelectItem value="20">20th of month</SelectItem>
            </SelectContent>
          </Select>
          <p className="mt-1 text-xs text-hrms-text-muted">
            Used when generating salary slips. Not shown on employee-facing slips.
          </p>
        </div>
      </div>
      <StructureLivePreview preview={preview} />
      <div>
        <Label htmlFor="revision-reason">Revision reason (required)</Label>
        <Input
          id="revision-reason"
          value={reason}
          onChange={(event) => onReasonChange(event.target.value)}
          className="mt-1"
        />
      </div>
      <Button type="button" onClick={onSave} disabled={reason.trim().length === 0}>
        Save new revision
      </Button>
    </div>
  )
}

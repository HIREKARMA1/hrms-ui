/**
 * Editable component lines grouped by type, with live monthly amounts.
 * Used by ConfigureStructureDialog.
 */

import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import type { SalaryComponentDto } from '../../api/payrollApi'
import { SALARY_CALC_RULE_LABELS } from '../../constants/salaryTemplates'
import type {
  SalaryCalcRule,
  SalaryLineType,
  SalaryStructureFlags,
  StructureLine,
} from '../../types/salaryStructure'
import { formatCurrency } from '../../utils/formatCurrency'
import { lineFromComponent } from '../../utils/mapSalaryVersion'
import { isStatutoryOff, type ResolvedLine } from '../../utils/salaryLineCalc'
import { SalaryTypePill } from './SalaryTypePill'

const SECTIONS: Array<{ type: SalaryLineType; title: string; tone: string }> = [
  { type: 'EARNING', title: 'Earnings', tone: 'text-emerald-700' },
  { type: 'EMPLOYER', title: 'Employer contributions', tone: 'text-sky-700' },
  { type: 'DEDUCTION', title: 'Employee deductions', tone: 'text-amber-700' },
]

const CONTROL =
  'h-10 w-full rounded-xl border border-hrms-border bg-white px-3 text-sm text-hrms-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hrms-focus disabled:bg-hrms-muted-bg disabled:text-hrms-text-muted'

function rulesFor(line: StructureLine): SalaryCalcRule[] {
  const rules: SalaryCalcRule[] = ['FIXED', 'PERCENT_OF']
  if (line.type === 'EARNING') rules.push('BALANCING')
  if (line.slabs?.length) rules.push('SLAB')
  return rules
}

type StructureComponentsTableProps = {
  lines: ResolvedLine[]
  flags: SalaryStructureFlags
  catalog: SalaryComponentDto[]
  readOnly?: boolean
  onChange: (next: StructureLine[]) => void
}

export function StructureComponentsTable({
  lines,
  flags,
  catalog,
  readOnly = false,
  onChange,
}: StructureComponentsTableProps) {
  const [adding, setAdding] = useState(false)
  const available = catalog.filter(
    (c) => c.isActive && !lines.some((l) => l.componentId === c.id),
  )

  function patch(componentId: string, next: Partial<StructureLine>) {
    onChange(lines.map((l) => (l.componentId === componentId ? { ...l, ...next } : l)))
  }

  function changeRule(line: StructureLine, calcMode: SalaryCalcRule) {
    if (calcMode === 'BALANCING') {
      // Only one balancing figure: the previous one becomes a fixed amount.
      onChange(
        lines.map((l) => {
          if (l.componentId === line.componentId) return { ...l, calcMode, percent: null }
          if (l.calcMode === 'BALANCING') {
            return { ...l, calcMode: 'FIXED', amount: (l as ResolvedLine).monthly ?? 0 }
          }
          return l
        }),
      )
      return
    }
    patch(line.componentId, {
      calcMode,
      percent: calcMode === 'PERCENT_OF' ? (line.percent ?? 0) : null,
      percentOfCode: calcMode === 'PERCENT_OF' ? (line.percentOfCode ?? 'BASIC') : line.percentOfCode,
    })
  }

  return (
    <div className="overflow-hidden rounded-xl border border-hrms-border">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] table-fixed text-left text-sm">
          <colgroup>
            <col className="w-[22%]" />
            <col className="w-[16%]" />
            <col className="w-[22%]" />
            <col className="w-[18%]" />
            <col className="w-[15%]" />
            <col className="w-[7%]" />
          </colgroup>
          <thead className="bg-hrms-muted-bg text-xs uppercase tracking-wide text-hrms-text-secondary">
            <tr>
              <th className="px-3 py-2.5 font-semibold">Component</th>
              <th className="px-3 py-2.5 font-semibold">Type</th>
              <th className="px-3 py-2.5 font-semibold">Calculation</th>
              <th className="px-3 py-2.5 font-semibold">Value</th>
              <th className="px-3 py-2.5 text-right font-semibold">Monthly</th>
              <th className="px-2 py-2.5" aria-label="Remove" />
            </tr>
          </thead>
          {SECTIONS.map((section) => {
            const rows = lines.filter((l) => l.type === section.type)
            if (!rows.length) return null
            return (
              <tbody key={section.type}>
                <tr className="bg-hrms-muted-bg/50">
                  <td
                    colSpan={6}
                    className={cn('px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide', section.tone)}
                  >
                    {section.title}
                  </td>
                </tr>
                {rows.map((line) => {
                  const off = isStatutoryOff(line.code, flags)
                  return (
                    <tr key={line.componentId} className="border-t border-hrms-border/60">
                      <td className="px-3 py-2 font-semibold text-hrms-navy">{line.name}</td>
                      <td className="px-3 py-2">
                        <SalaryTypePill type={line.type} />
                      </td>
                      <td className="px-3 py-2">
                        <select
                          aria-label={`${line.name} calculation`}
                          className={CONTROL}
                          value={line.calcMode}
                          disabled={readOnly}
                          onChange={(event) => changeRule(line, event.target.value as SalaryCalcRule)}
                        >
                          {rulesFor(line).map((rule) => (
                            <option key={rule} value={rule}>
                              {SALARY_CALC_RULE_LABELS[rule]}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-3 py-2">
                        <LineValueInput line={line} readOnly={readOnly} onPatch={patch} />
                      </td>
                      <td className="px-3 py-2 text-right font-semibold tabular-nums text-hrms-navy">
                        {off ? (
                          <span className="text-xs font-medium text-hrms-text-muted">Off</span>
                        ) : (
                          formatCurrency(line.monthly)
                        )}
                      </td>
                      <td className="px-2 py-2 text-right">
                        {!readOnly && line.code !== 'BASIC' ? (
                          <button
                            type="button"
                            className="rounded-md p-1.5 text-hrms-text-muted hover:bg-hrms-muted-bg hover:text-hrms-danger"
                            aria-label={`Remove ${line.name}`}
                            onClick={() =>
                              onChange(lines.filter((l) => l.componentId !== line.componentId))
                            }
                          >
                            <Trash2 className="h-4 w-4" aria-hidden />
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            )
          })}
        </table>
      </div>
      {!readOnly ? (
        <div className="relative border-t border-hrms-border/60 px-3 py-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1.5 border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
            disabled={!available.length}
            onClick={() => setAdding((v) => !v)}
            aria-expanded={adding}
          >
            <Plus className="h-4 w-4" aria-hidden />
            Add component
          </Button>
          {adding && available.length ? (
            <ul
              role="menu"
              className="absolute bottom-full left-3 z-10 mb-1 max-h-64 w-72 overflow-y-auto rounded-xl border border-hrms-border bg-white p-1 shadow-lg"
            >
              {available.map((component) => (
                <li key={component.id}>
                  <button
                    type="button"
                    role="menuitem"
                    className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-hrms-muted-bg"
                    onClick={() => {
                      const next = lineFromComponent(component)
                      onChange([
                        ...lines,
                        next.calcMode === 'BALANCING' && lines.some((l) => l.calcMode === 'BALANCING')
                          ? { ...next, calcMode: 'FIXED' }
                          : next,
                      ])
                      setAdding(false)
                    }}
                  >
                    <span className="font-medium text-hrms-navy">{component.name}</span>
                    <SalaryTypePill type={component.type} />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

function LineValueInput({
  line,
  readOnly,
  onPatch,
}: {
  line: StructureLine
  readOnly: boolean
  onPatch: (componentId: string, next: Partial<StructureLine>) => void
}) {
  if (line.calcMode === 'BALANCING') {
    return <input aria-label={`${line.name} value`} className={CONTROL} value="Auto" disabled readOnly />
  }
  if (line.calcMode === 'SLAB') {
    return <input aria-label={`${line.name} value`} className={CONTROL} value="By slab" disabled readOnly />
  }
  const percent = line.calcMode === 'PERCENT_OF'
  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-hrms-text-muted">
        {percent ? '' : '₹'}
      </span>
      <input
        aria-label={`${line.name} ${percent ? 'percent' : 'amount'}`}
        type="number"
        min={0}
        max={percent ? 100 : undefined}
        step={percent ? 0.01 : 1}
        className={cn(CONTROL, percent ? 'pr-7' : 'pl-7')}
        value={percent ? (line.percent ?? 0) : line.amount}
        disabled={readOnly}
        onChange={(event) => {
          const value = Math.max(0, Number(event.target.value) || 0)
          onPatch(line.componentId, percent ? { percent: Math.min(100, value) } : { amount: value })
        }}
      />
      {percent ? (
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-hrms-text-muted">
          %
        </span>
      ) : null}
    </div>
  )
}

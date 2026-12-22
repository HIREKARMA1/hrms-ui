/**
 * Every salary version for one employee: scheduled, current and past.
 * Used by ConfigureStructureDialog's Revision history tab.
 */

import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import { useListSalaryVersionsQuery, type StructureVersionDto } from '../../api/payrollApi'
import type { SalaryVersionStatus } from '../../types/salaryStructure'
import { formatCurrency } from '../../utils/formatCurrency'
import { formatDate } from '../../utils/formatDate'
import { SalaryTypePill } from './SalaryTypePill'

const STATUS_PILL: Record<SalaryVersionStatus, { label: string; className: string }> = {
  SCHEDULED: { label: 'Scheduled', className: 'bg-sky-50 text-sky-700' },
  CURRENT: { label: 'Current', className: 'bg-emerald-50 text-emerald-700' },
  PAST: { label: 'Past', className: 'bg-hrms-muted-bg text-hrms-text-secondary' },
  REPLACED: { label: 'Replaced', className: 'bg-hrms-muted-bg text-hrms-text-muted' },
}

type RevisionHistoryTabProps = {
  employeeId: string
  onRevise?: () => void
}

export function RevisionHistoryTab({ employeeId, onRevise }: RevisionHistoryTabProps) {
  const { data, isLoading, isError } = useListSalaryVersionsQuery(employeeId)
  const [openId, setOpenId] = useState<string | null>(null)
  const versions = data?.items ?? []

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-hrms-text-secondary">
          Every change is saved as a new version. Past versions are never overwritten.
        </p>
        {onRevise ? (
          <Button type="button" onClick={onRevise}>
            Revise salary
          </Button>
        ) : null}
      </div>
      {isLoading ? <p className="text-sm text-hrms-text-secondary">Loading versions…</p> : null}
      {isError ? (
        <p className="text-sm text-hrms-danger">Could not load the revision history.</p>
      ) : null}
      <ul className="space-y-3">
        {versions.map((version, index) => (
          <VersionRow
            key={version.id}
            version={version}
            first={index === versions.length - 1}
            open={openId === version.id}
            onToggle={() => setOpenId(openId === version.id ? null : version.id)}
          />
        ))}
      </ul>
    </div>
  )
}

function VersionRow({
  version,
  first,
  open,
  onToggle,
}: {
  version: StructureVersionDto
  first: boolean
  open: boolean
  onToggle: () => void
}) {
  const pill = STATUS_PILL[version.status]
  const change = version.change
  return (
    <li
      className={cn(
        'rounded-xl border p-4',
        version.status === 'CURRENT' ? 'border-emerald-200 bg-emerald-50/50' : 'border-hrms-border',
      )}
    >
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <div className="w-24">
          <p className="font-semibold text-hrms-navy">{formatDate(version.effectiveFrom)}</p>
          <p className="text-xs text-hrms-text-muted">Effective</p>
        </div>
        <div className="min-w-[10rem] flex-1">
          <p className="font-semibold text-hrms-navy">{version.reason ?? 'Revision'}</p>
          <p className="text-xs text-hrms-text-muted">
            {first ? 'Set' : 'Revised'} by {version.createdByName ?? 'Admin'} ·{' '}
            {formatDate(String(version.createdAt).slice(0, 10))}
          </p>
        </div>
        <div className="text-right">
          <p className="text-lg font-bold tabular-nums text-hrms-navy">
            {formatCurrency(version.monthlyCtc)}
          </p>
          {change && change.amount !== 0 ? (
            <p
              className={cn(
                'text-xs font-semibold tabular-nums',
                change.amount > 0 ? 'text-emerald-700' : 'text-hrms-danger',
              )}
            >
              {change.percent != null
                ? `${change.amount > 0 ? '+' : ''}${change.percent}% · `
                : ''}
              {change.amount > 0 ? '+' : '−'}
              {formatCurrency(Math.abs(change.amount))}
            </p>
          ) : null}
        </div>
        <span
          className={cn('inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold', pill.className)}
        >
          {pill.label}
        </span>
        <Button type="button" variant="outline" size="sm" aria-expanded={open} onClick={onToggle}>
          {open ? 'Hide' : 'View'}
        </Button>
      </div>
      {open ? (
        <table className="mt-4 w-full text-left text-sm">
          <thead className="text-xs uppercase tracking-wide text-hrms-text-muted">
            <tr>
              <th className="py-1.5 font-semibold">Component</th>
              <th className="py-1.5 font-semibold">Type</th>
              <th className="py-1.5 text-right font-semibold">Monthly</th>
            </tr>
          </thead>
          <tbody>
            {version.lines.map((line) => (
              <tr key={line.componentId} className="border-t border-hrms-border/60">
                <td className="py-1.5 text-hrms-navy">{line.name}</td>
                <td className="py-1.5">
                  <SalaryTypePill type={line.type} />
                </td>
                <td className="py-1.5 text-right tabular-nums">{formatCurrency(line.monthly)}</td>
              </tr>
            ))}
            <TotalRow label="Gross salary" value={version.totals.gross} />
            <TotalRow label="CTC" value={version.totals.ctc} />
            <TotalRow label="In-hand salary" value={version.totals.inHand} />
          </tbody>
        </table>
      ) : null}
    </li>
  )
}

function TotalRow({ label, value }: { label: string; value: number }) {
  return (
    <tr className="border-t border-hrms-border/60 font-semibold text-hrms-navy">
      <td className="py-1.5" colSpan={2}>
        {label}
      </td>
      <td className="py-1.5 text-right tabular-nums">{formatCurrency(value)}</td>
    </tr>
  )
}

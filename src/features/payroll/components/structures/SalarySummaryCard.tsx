/**
 * Live Gross / CTC / In-hand summary and the PF, ESI, PT switches.
 * Used by ConfigureStructureDialog.
 */

import { Switch } from '@/components/ui/switch'

import type { SalaryStructureFlags, StructureTotals } from '../../types/salaryStructure'
import { formatCurrency } from '../../utils/formatCurrency'

type SalarySummaryCardProps = {
  totals: StructureTotals
  flags: SalaryStructureFlags
  readOnly?: boolean
  onFlagsChange: (next: SalaryStructureFlags) => void
}

const FLAG_ROWS: Array<{ key: keyof SalaryStructureFlags; label: string }> = [
  { key: 'pfApplicable', label: 'PF applicable' },
  { key: 'esiApplicable', label: 'ESI applicable' },
  { key: 'professionalTaxApplicable', label: 'Professional tax applicable' },
]

export function SalarySummaryCard({ totals, flags, readOnly = false, onFlagsChange }: SalarySummaryCardProps) {
  return (
    <div className="space-y-4">
      <section className="rounded-xl border border-sky-100 bg-sky-50/40 p-4" aria-label="Salary summary">
        <h3 className="text-sm font-semibold text-hrms-navy">Salary summary</h3>
        <dl className="mt-3 divide-y divide-hrms-border/70">
          <SummaryRow label="Gross salary" hint="= total of all earnings" value={totals.gross} />
          <SummaryRow
            label="CTC"
            hint="= Gross + employer contributions"
            value={totals.ctc}
            emphasis
          />
          <SummaryRow label="In-hand salary" hint="= Gross − employee deductions" value={totals.inHand} />
        </dl>
      </section>
      <section className="rounded-xl border border-hrms-border p-4" aria-label="Statutory">
        <h3 className="text-sm font-semibold text-hrms-navy">Statutory</h3>
        <div className="mt-3 space-y-3">
          {FLAG_ROWS.map((row) => (
            <label key={row.key} className="flex items-center justify-between gap-3 text-sm text-hrms-navy">
              {row.label}
              <Switch
                checked={flags[row.key]}
                disabled={readOnly}
                onCheckedChange={(checked) => onFlagsChange({ ...flags, [row.key]: checked })}
                aria-label={row.label}
              />
            </label>
          ))}
        </div>
      </section>
    </div>
  )
}

function SummaryRow({
  label,
  hint,
  value,
  emphasis = false,
}: {
  label: string
  hint: string
  value: number
  emphasis?: boolean
}) {
  return (
    <div className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
      <div>
        <dt className="text-sm text-hrms-navy">{label}</dt>
        <p className="text-[11px] text-hrms-text-muted">{hint}</p>
      </div>
      <dd
        className={
          emphasis
            ? 'text-2xl font-bold tabular-nums text-emerald-700'
            : 'text-lg font-bold tabular-nums text-hrms-navy'
        }
      >
        {formatCurrency(value)}
      </dd>
    </div>
  )
}

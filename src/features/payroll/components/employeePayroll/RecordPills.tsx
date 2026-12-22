import { cn } from '@/lib/utils'

import type { SalaryState, SlipState, StatutoryStatus } from '../../types/payslipRecords'
import { epfLabel, salaryStateLabel, SLIP_STATE_LABEL } from '../../utils/payrollRecordState'

const PILL = 'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium'

const TONE = {
  muted: 'bg-slate-100 text-slate-600',
  success: 'bg-emerald-50 text-emerald-700',
  warning: 'bg-amber-50 text-amber-700',
  danger: 'bg-rose-50 text-rose-700',
} as const

export function SlipPill({ state }: { state: SlipState }) {
  const tone = state === 'GENERATED' ? 'success' : state === 'OUTDATED' ? 'warning' : 'muted'
  return <span className={cn(PILL, TONE[tone])}>{SLIP_STATE_LABEL[state]}</span>
}

export function SalaryPill({ state, amountPaid = 0 }: { state: SalaryState; amountPaid?: number }) {
  const tone =
    state === 'PAID' ? 'success' : state === 'OVERPAID' ? 'danger' : 'warning'
  return (
    <span className={cn(PILL, TONE[tone])}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />
      {salaryStateLabel(state, amountPaid)}
    </span>
  )
}

export function EpfPill({ status }: { status: StatutoryStatus | null | undefined }) {
  const label = epfLabel(status)
  if (label === '—') return <span className="text-hrms-text-muted">—</span>
  return <span className={cn(PILL, label === 'Sent' ? TONE.success : TONE.warning)}>{label}</span>
}

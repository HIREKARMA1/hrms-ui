import { cn } from '@/lib/utils'

import type { VariableSource, VariableStatus } from '../../types/variablePay'
import { VARIABLE_SOURCE_LABEL, VARIABLE_STATUS_LABEL } from '../../utils/variablePayView'

const PILL =
  'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium'

const STATUS_TONE: Record<VariableStatus, string> = {
  DRAFT: 'bg-slate-100 text-slate-600',
  PENDING: 'bg-amber-50 text-amber-700',
  APPROVED: 'bg-emerald-50 text-emerald-700',
  REJECTED: 'bg-rose-50 text-rose-700',
}

const SOURCE_TONE: Record<VariableSource, string> = {
  MANUAL: 'bg-slate-100 text-slate-600',
  ATTENDANCE: 'bg-sky-50 text-sky-700',
  EMPLOYEE_REQUEST: 'bg-violet-50 text-violet-700',
}

export function VariableStatusPill({
  status,
  title,
}: {
  status: VariableStatus
  title?: string | null
}) {
  return (
    <span className={cn(PILL, STATUS_TONE[status])} title={title ?? undefined}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />
      {VARIABLE_STATUS_LABEL[status]}
    </span>
  )
}

export function VariableSourcePill({ source }: { source: VariableSource }) {
  return <span className={cn(PILL, SOURCE_TONE[source])}>{VARIABLE_SOURCE_LABEL[source]}</span>
}

import { cn } from '@/lib/utils'

import { SALARY_LINE_TYPE_LABELS } from '../../constants/salaryTemplates'
import type { SalaryLineType } from '../../types/salaryStructure'

const TONES: Record<SalaryLineType, string> = {
  EARNING: 'bg-emerald-50 text-emerald-700',
  EMPLOYER: 'bg-sky-50 text-sky-700',
  DEDUCTION: 'bg-amber-50 text-amber-800',
}

export function SalaryTypePill({ type }: { type: SalaryLineType }) {
  return (
    <span className={cn('inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold', TONES[type])}>
      {SALARY_LINE_TYPE_LABELS[type]}
    </span>
  )
}

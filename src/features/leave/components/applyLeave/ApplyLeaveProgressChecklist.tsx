/**
 * Step readiness for the apply-leave preview column.
 */

import { Check } from 'lucide-react'

import { cn } from '@/lib/utils'

type Props = {
  hasType: boolean
  hasDates: boolean
  hasReason: boolean
}

const STEPS = [
  { key: 'type' as const, label: 'Leave type' },
  { key: 'dates' as const, label: 'Dates' },
  { key: 'reason' as const, label: 'Reason' },
]

export function ApplyLeaveProgressChecklist({ hasType, hasDates, hasReason }: Props) {
  const done = { type: hasType, dates: hasDates, reason: hasReason }

  return (
    <ul className="mt-3 space-y-1.5" aria-label="Request progress">
      {STEPS.map((step) => {
        const complete = done[step.key]
        return (
          <li key={step.key} className="flex items-center gap-2 text-xs">
            <span
              className={cn(
                'flex h-4 w-4 shrink-0 items-center justify-center rounded-full border',
                complete
                  ? 'border-hrms-primary bg-hrms-primary text-white'
                  : 'border-hrms-border bg-white text-transparent',
              )}
              aria-hidden
            >
              {complete ? <Check className="h-2.5 w-2.5" strokeWidth={3} /> : null}
            </span>
            <span className={cn(complete ? 'text-hrms-navy font-medium' : 'text-hrms-text-muted')}>{step.label}</span>
          </li>
        )
      })}
    </ul>
  )
}
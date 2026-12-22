/**
 * Segmented control for Overtime / Bonus / Incentives with entry counts.
 * Muted track with elevated active segment; supports arrow keys.
 */

import type { KeyboardEvent } from 'react'

import { cn } from '@/lib/utils'

import { VARIABLE_PAY_SEGMENTS, type VariablePaySegmentId } from '../../hooks/useVariablePaySegment'
import { PAYROLL_MOTION } from '../shared/payrollUi'

type VariablePaySegmentProps = {
  segment: VariablePaySegmentId
  counts?: Partial<Record<VariablePaySegmentId, number>>
  onChange: (value: VariablePaySegmentId) => void
  onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void
}

export function VariablePaySegment({ segment, counts, onChange, onKeyDown }: VariablePaySegmentProps) {
  return (
    <div
      role="tablist"
      aria-label="Variable pay sections"
      className="inline-flex max-w-full gap-1 overflow-x-auto rounded-xl bg-hrms-muted-bg p-1"
    >
      {VARIABLE_PAY_SEGMENTS.map((item) => {
        const isActive = segment === item
        const count = counts?.[item]
        return (
          <button
            key={item}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(item)}
            onKeyDown={onKeyDown}
            className={cn(
              'inline-flex shrink-0 items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium',
              PAYROLL_MOTION,
              isActive
                ? 'bg-white font-semibold text-hrms-primary shadow-sm'
                : 'text-hrms-text-secondary hover:text-hrms-navy',
            )}
          >
            {item}
            {count != null ? (
              <span
                className={cn(
                  'min-w-5 rounded-full px-1.5 text-center text-xs tabular-nums',
                  isActive ? 'bg-hrms-lavender text-hrms-primary' : 'bg-white/70 text-hrms-text-secondary',
                )}
              >
                {count}
              </span>
            ) : null}
          </button>
        )
      })}
    </div>
  )
}

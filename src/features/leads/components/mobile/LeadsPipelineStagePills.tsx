import { cn } from '@/lib/utils'

import type { LeadStatus } from '../../types/lead'
import { ACTIVE_PIPELINE_STATUSES } from '../pipeline/pipelineStages'

type LeadsPipelineStagePillsProps = {
  activeStage: LeadStatus
  onStageChange: (stage: LeadStatus) => void
  counts: Partial<Record<LeadStatus, number>>
  stages?: LeadStatus[]
}

export function LeadsPipelineStagePills({
  activeStage,
  onStageChange,
  counts,
  stages = ACTIVE_PIPELINE_STATUSES,
}: LeadsPipelineStagePillsProps) {
  return (
    <div
      className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      role="tablist"
      aria-label="Pipeline stages"
    >
      {stages.map((stage) => {
        const active = stage === activeStage
        const count = counts[stage] ?? 0
        return (
          <button
            key={stage}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onStageChange(stage)}
            className={cn(
              'shrink-0 rounded-full px-3.5 py-2 text-[13px] font-semibold transition-colors',
              active
                ? 'bg-[#0F766E] text-white shadow-[0_4px_12px_rgba(15,118,110,0.28)]'
                : 'border border-[#E2E6EF] bg-white text-[#17213A]',
            )}
          >
            {stage} · {count}
          </button>
        )
      })}
    </div>
  )
}

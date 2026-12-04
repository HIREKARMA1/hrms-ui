import { Inbox } from 'lucide-react'
import { useMemo, useState } from 'react'

import type { Lead, LeadStatus } from '../../types/lead'
import { ACTIVE_PIPELINE_STATUSES } from '../pipeline/pipelineStages'
import { sortPipelineLeads } from '../pipeline/sortPipelineLeads'
import { LeadsPipelineStageCard } from './LeadsPipelineStageCard'
import { LeadsPipelineStagePills } from './LeadsPipelineStagePills'

type LeadsPipelineMobileViewProps = {
  leads: Lead[]
  onOpenLead: (id: string) => void
  onMoveLead?: (lead: Lead, status: LeadStatus) => void
  canMove?: boolean
}

export function LeadsPipelineMobileView({
  leads,
  onOpenLead,
  onMoveLead,
  canMove = false,
}: LeadsPipelineMobileViewProps) {
  const counts = useMemo(() => {
    const map: Partial<Record<LeadStatus, number>> = {}
    for (const stage of ACTIVE_PIPELINE_STATUSES) map[stage] = 0
    for (const lead of leads) {
      if (ACTIVE_PIPELINE_STATUSES.includes(lead.status)) {
        map[lead.status] = (map[lead.status] ?? 0) + 1
      }
    }
    return map
  }, [leads])

  const firstNonEmpty =
    ACTIVE_PIPELINE_STATUSES.find((stage) => (counts[stage] ?? 0) > 0) ?? 'New'

  const [activeStage, setActiveStage] = useState<LeadStatus>(firstNonEmpty)

  const stageLeads = useMemo(
    () =>
      sortPipelineLeads(leads.filter((lead) => lead.status === activeStage)),
    [leads, activeStage],
  )

  return (
    <div className="space-y-4 lg:hidden">
      <LeadsPipelineStagePills
        activeStage={activeStage}
        onStageChange={setActiveStage}
        counts={counts}
      />

      <div className="flex items-center justify-between gap-2 px-0.5">
        <p className="text-[13px] font-semibold text-[#667085]">{activeStage}</p>
        <p className="text-[12px] text-[#98A2B3]">
          {stageLeads.length} lead{stageLeads.length === 1 ? '' : 's'}
        </p>
      </div>

      {stageLeads.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-[1.25rem] border border-[#E8EBF2] bg-white px-4 py-10 shadow-[0_2px_8px_rgba(23,33,58,0.04)]">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#F0FDFA] text-[#0F766E]">
            <Inbox className="h-6 w-6" />
          </span>
          <p className="mt-3 text-[14px] font-medium text-[#667085]">
            No leads in this stage.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {stageLeads.map((lead) => (
            <LeadsPipelineStageCard
              key={lead.id}
              lead={lead}
              onView={() => onOpenLead(lead.id)}
              canMove={canMove}
              onMove={
                onMoveLead ? (status) => onMoveLead(lead, status) : undefined
              }
            />
          ))}
        </div>
      )}
    </div>
  )
}

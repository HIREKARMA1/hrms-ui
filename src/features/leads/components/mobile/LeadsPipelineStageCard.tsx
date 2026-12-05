import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

import { LEAD_STATUSES } from '../../constants/leadOptions'
import type { Lead, LeadStatus } from '../../types/lead'
import { leadCompanyLabel } from '../../utils/leadDisplay'
import { LeadPriorityPill } from '../LeadPriorityPill'

type LeadsPipelineStageCardProps = {
  lead: Lead
  onView: () => void
  onMove?: (status: LeadStatus) => void
  canMove?: boolean
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-medium text-[#667085]">{label}</p>
      <p className="mt-0.5 truncate text-[13px] font-semibold text-[#17213A]">{value}</p>
    </div>
  )
}

export function LeadsPipelineStageCard({
  lead,
  onView,
  onMove,
  canMove = false,
}: LeadsPipelineStageCardProps) {
  const company = leadCompanyLabel(lead)
  const contact =
    lead.contactPerson.trim() ||
    lead.leadName.trim() ||
    lead.email.trim() ||
    '—'
  const statusLabel = lead.callStatusName?.trim() || lead.status
  const owner = lead.assignedEmployeeName?.trim() || 'Unassigned'
  const assignedBy = lead.assignedByEmployeeName?.trim() || '—'
  const source = lead.source?.trim() || lead.sheetSource?.trim() || '—'
  const moveTargets = LEAD_STATUSES.filter((s) => s !== lead.status)

  return (
    <article className="rounded-[1.25rem] border border-[#E8EBF2] bg-white p-4 shadow-[0_2px_8px_rgba(23,33,58,0.04)]">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-medium text-[#98A2B3]">{lead.id}</p>
          <p className="mt-0.5 text-[15px] font-bold text-[#17213A]">{company}</p>
          <p className="mt-0.5 text-[13px] text-[#667085]">{contact}</p>
        </div>
        <span className="shrink-0 rounded-full bg-[#E6EFFE] px-2.5 py-1 text-[11px] font-semibold text-[#3B82F6]">
          {statusLabel}
        </span>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2.5 border-t border-[#EEF0F6] pt-3">
        <Field label="Source" value={source} />
        <div className="min-w-0">
          <p className="text-[11px] font-medium text-[#667085]">Priority</p>
          <div className="mt-0.5">
            <LeadPriorityPill priority={lead.priority} />
          </div>
        </div>
        <Field label="Owner" value={owner} />
        <Field label="Assigned by" value={assignedBy} />
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#EEF0F6] pt-3">
        <button
          type="button"
          className="text-[13px] font-semibold text-[#0F766E]"
          onClick={onView}
        >
          View &gt;
        </button>
        {canMove && onMove ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 rounded-lg border-[#E2E6EF]"
              >
                Update status
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="max-h-64 overflow-y-auto">
              {moveTargets.map((status) => (
                <DropdownMenuItem
                  key={status}
                  className="text-sm"
                  onSelect={() => onMove(status)}
                >
                  {status}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>
    </article>
  )
}

import { X } from 'lucide-react'

import type { LeadsListQuery } from '../../context/leadsContext'
import { CLEARED_REPORT_FILTERS } from '../../utils/leadsTabListQuery'

type LeadsDrillFilterChipsProps = {
  query: LeadsListQuery
  onChange: (patch: Partial<LeadsListQuery>) => void
  employeeName: (id: string) => string
}

/** Filters applied from the Lead activity report, each removable. */
export function LeadsDrillFilterChips({ query, onChange, employeeName }: LeadsDrillFilterChipsProps) {
  const chips: Array<{ key: string; label: string; clear: Partial<LeadsListQuery> }> = []

  if (query.createdByEmployeeId) {
    chips.push({
      key: 'creator',
      label: `Created by ${employeeName(query.createdByEmployeeId)}`,
      clear: { createdByEmployeeId: undefined },
    })
  }
  if (query.calledOn) {
    chips.push({
      key: 'called',
      label: query.calledByEmployeeId
        ? `Called on ${query.calledOn} by ${employeeName(query.calledByEmployeeId)}`
        : `Called on ${query.calledOn}`,
      clear: { calledOn: undefined, calledByEmployeeId: undefined },
    })
  }
  if (query.needsAction) {
    chips.push({ key: 'action', label: 'Needs action', clear: { needsAction: undefined } })
  }
  if (query.assignedEmployeeId && query.needsAction) {
    chips.push({
      key: 'owner',
      label: `Owner ${employeeName(query.assignedEmployeeId)}`,
      clear: { assignedEmployeeId: undefined },
    })
  }

  if (chips.length === 0) return null

  return (
    <div className="flex flex-wrap items-center gap-2">
      {chips.map((chip) => (
        <span
          key={chip.key}
          className="inline-flex items-center gap-1 rounded-full border border-hrms-lavender-border bg-hrms-lavender/50 py-1 pr-1 pl-3 text-xs font-medium text-hrms-navy"
        >
          {chip.label}
          <button
            type="button"
            className="rounded-full p-0.5 hover:bg-white/70"
            onClick={() => onChange(chip.clear)}
            aria-label={`Remove filter: ${chip.label}`}
          >
            <X className="size-3" aria-hidden />
          </button>
        </span>
      ))}
      <button
        type="button"
        className="text-xs font-medium text-hrms-primary hover:underline"
        onClick={() => onChange({ ...CLEARED_REPORT_FILTERS, assignedEmployeeId: undefined })}
      >
        Clear report filters
      </button>
    </div>
  )
}

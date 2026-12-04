import { useCallback, useMemo, useState } from 'react'

import type { UserRole } from '@/features/leave/constants/userRoles'
import { isEmployeeExperience, isManagerExperience } from '@/features/leave/constants/userRoles'

import type { LeadsListScope } from '../../constants/leadsDemoActor'
import { useLeads } from '../../hooks/useLeads'
import { useLeadsScope } from '../../hooks/useLeadsScope'
import type { Lead, LeadStatus } from '../../types/lead'
import { LeadDeleteConfirmDialog } from '../LeadDeleteConfirmDialog'
import { LeadsPipelineMobileView } from '../mobile/LeadsPipelineMobileView'
import { LeadsPipelineClosedSection } from './LeadsPipelineClosedSection'
import { LeadsPipelineTable } from './LeadsPipelineTable'
import { ACTIVE_PIPELINE_STATUSES } from './pipelineStages'
import { sortPipelineLeads } from './sortPipelineLeads'
import {
  LeadsPipelineToolbar,
  type PipelineStatusFilter,
} from './LeadsPipelineToolbar'

type LeadsPipelineTabProps = {
  role: UserRole
  onOpenEdit: (lead: Lead) => void
}

export function LeadsPipelineTab({ role, onOpenEdit }: LeadsPipelineTabProps) {
  const scope: LeadsListScope = isEmployeeExperience(role)
    ? 'my'
    : isManagerExperience(role)
      ? 'team'
      : 'org'
  const {
    scopedLeads,
    setSelectedLeadId,
    deleteLead,
    canEditLead,
    canDeleteLeads,
  } = useLeadsScope(role, scope)
  const { updateLeadStatus } = useLeads()

  const [search, setSearch] = useState('')
  const [priorityFilter, setPriorityFilter] = useState('All')
  const [deleteTarget, setDeleteTarget] = useState<Lead | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [statusFilter, setStatusFilter] = useState<PipelineStatusFilter>('All active')

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase()
    return scopedLeads.filter((lead) => {
      if (priorityFilter !== 'All' && lead.priority !== priorityFilter) return false
      if (!q) return true
      return (
        lead.id.toLowerCase().includes(q) ||
        lead.leadName.toLowerCase().includes(q) ||
        lead.companyName.toLowerCase().includes(q) ||
        lead.email.toLowerCase().includes(q) ||
        lead.contactPerson.toLowerCase().includes(q)
      )
    })
  }, [scopedLeads, search, priorityFilter])

  const activeCount = useMemo(
    () => filteredLeads.filter((l) => ACTIVE_PIPELINE_STATUSES.includes(l.status)).length,
    [filteredLeads],
  )
  const wonCount = useMemo(() => filteredLeads.filter((l) => l.status === 'Won').length, [filteredLeads])
  const lostCount = useMemo(() => filteredLeads.filter((l) => l.status === 'Lost').length, [filteredLeads])

  const leadsByStatus = useMemo(() => {
    const map = new Map<LeadStatus, Lead[]>()
    for (const lead of filteredLeads) {
      const list = map.get(lead.status) ?? []
      list.push(lead)
      map.set(lead.status, list)
    }
    return map
  }, [filteredLeads])

  const activePipelineLeads = useMemo(() => {
    let rows = filteredLeads.filter((lead) => ACTIVE_PIPELINE_STATUSES.includes(lead.status))
    if (statusFilter !== 'All active') {
      rows = rows.filter((lead) => lead.status === statusFilter)
    }
    return sortPipelineLeads(rows)
  }, [filteredLeads, statusFilter])

  const mobilePipelineLeads = useMemo(
    () => filteredLeads.filter((lead) => ACTIVE_PIPELINE_STATUSES.includes(lead.status)),
    [filteredLeads],
  )

  const handleMove = useCallback(
    async (lead: Lead, status: LeadStatus) => {
      if (!canEditLead) return
      await updateLeadStatus(lead.id, status)
    },
    [canEditLead, updateLeadStatus],
  )

  const handleDeleteRequest = useCallback(
    (lead: Lead) => {
      if (!canDeleteLeads) return
      setDeleteTarget(lead)
    },
    [canDeleteLeads],
  )

  const openLead = useCallback((id: string) => setSelectedLeadId(id), [setSelectedLeadId])

  return (
    <div className="space-y-4">
      <div className="hidden lg:block">
        <LeadsPipelineToolbar
          search={search}
          onSearchChange={setSearch}
          priorityFilter={priorityFilter}
          onPriorityChange={setPriorityFilter}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          activeCount={activeCount}
          wonCount={wonCount}
          lostCount={lostCount}
        />
      </div>

      {/* Mobile stage pills + cards */}
      <LeadsPipelineMobileView
        leads={mobilePipelineLeads}
        onOpenLead={openLead}
        canMove={canEditLead}
        onMoveLead={canEditLead ? handleMove : undefined}
      />

      {/* Desktop table */}
      <section aria-label="Active pipeline" className="hidden lg:block">
        <div className="mb-2 flex items-baseline justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-hrms-text-secondary">
              Active pipeline
            </h2>
            <span className="hidden text-xs text-hrms-text-muted sm:inline">New → Negotiation</span>
          </div>
          <span className="hidden text-xs text-hrms-text-muted lg:inline">
            Row opens lead · Actions: move stage, edit, delete
          </span>
        </div>
        <LeadsPipelineTable
          leads={activePipelineLeads}
          emptyMessage="No active leads match your filters. Try another stage or clear search."
          onOpenLead={openLead}
          onOpenEdit={onOpenEdit}
          canMove={false}
          canEdit={canEditLead}
          canDelete={canDeleteLeads}
          onMove={handleMove}
          onDelete={handleDeleteRequest}
        />
      </section>

      <div className="hidden lg:block">
        <LeadsPipelineClosedSection
          leadsByStatus={leadsByStatus}
          wonCount={wonCount}
          lostCount={lostCount}
          onOpenLead={openLead}
          onOpenEdit={onOpenEdit}
          canMove={false}
          canEdit={canEditLead}
          canDelete={canDeleteLeads}
          onMoveLead={handleMove}
          onDeleteLead={handleDeleteRequest}
        />
      </div>

      <LeadDeleteConfirmDialog
        lead={deleteTarget}
        open={Boolean(deleteTarget)}
        loading={deleting}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeleteTarget(null)
        }}
        onConfirm={async () => {
          if (!deleteTarget || !canDeleteLeads) return
          setDeleting(true)
          try {
            await deleteLead(deleteTarget.id)
            setDeleteTarget(null)
          } finally {
            setDeleting(false)
          }
        }}
      />
    </div>
  )
}

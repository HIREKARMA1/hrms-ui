import { useMemo, useState } from 'react'

import { cn } from '@/lib/utils'
import type { UserRole } from '@/features/leave/constants/userRoles'

import type { LeadsListScope } from '../../constants/leadsDemoActor'
import { LEAD_PRIORITIES } from '../../constants/leadOptions'
import { useListLeadCallStatusesQuery } from '../../api/leadCallStatusesApi'
import { useLeadsScope } from '../../hooks/useLeadsScope'
import type { Lead } from '../../types/lead'
import { leadCompanyLabel } from '../../utils/leadDisplay'
import { LeadCallStatusPill } from '../LeadCallStatusPill'
import { LeadDeleteConfirmDialog } from '../LeadDeleteConfirmDialog'
import { LeadPriorityPill } from '../LeadPriorityPill'
import {
  LeadSheetsImportControls,
  LeadSheetsSyncMeta,
} from '../LeadSheetsImportControls'
import { LeadCallStatusAddControls } from '../taxonomy/LeadCallStatusAddControls'
import { LeadTaxonomyAddControls } from '../taxonomy/LeadTaxonomyAddControls'
import {
  LEADS_TABLE_ROW,
  LEADS_TABLE_ROW_ODD,
  LEADS_TABLE_SHELL,
  LEADS_TABLE_THEAD,
} from '../shared/leadsUi'
import { AssignLeadDialog } from './AssignLeadDialog'
import { LeadsListRowActions } from './LeadsListRowActions'
import { LeadsListToolbar } from './LeadsListToolbar'

type ScopedLeadsListTabProps = {
  role: UserRole
  scope: LeadsListScope
  title: string
  onOpenCreate?: () => void
  onOpenEdit: (lead: Lead) => void
}

export function ScopedLeadsListTab({
  role,
  scope,
  title,
  onOpenCreate,
  onOpenEdit,
}: ScopedLeadsListTabProps) {
  const {
    scopedLeads,
    setSelectedLeadId,
    deleteLead,
    canCreateLeads,
    canEditLead,
    canDeleteLeads,
    canAssignLeads,
  } = useLeadsScope(role, scope)
  const showActions = canEditLead || canDeleteLeads || canAssignLeads
  const [search, setSearch] = useState('')
  const [priorityFilter, setPriorityFilter] = useState('All')
  const [callStatusFilter, setCallStatusFilter] = useState('All')
  const [assignLead, setAssignLead] = useState<Lead | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Lead | null>(null)
  const [deleting, setDeleting] = useState(false)
  const { data: callStatusesPage } = useListLeadCallStatusesQuery({ isActive: true })
  const callStatuses = callStatusesPage?.items ?? []

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return scopedLeads.filter((lead) => {
      if (priorityFilter !== 'All' && lead.priority !== priorityFilter) return false
      if (callStatusFilter !== 'All' && lead.callStatusId !== callStatusFilter) return false
      if (!q) return true
      return (
        lead.id.toLowerCase().includes(q) ||
        lead.leadName.toLowerCase().includes(q) ||
        lead.companyName.toLowerCase().includes(q) ||
        lead.email.toLowerCase().includes(q) ||
        lead.phone.toLowerCase().includes(q) ||
        lead.position.toLowerCase().includes(q) ||
        (lead.callStatusName ?? '').toLowerCase().includes(q)
      )
    })
  }, [scopedLeads, search, priorityFilter, callStatusFilter])

  return (
    <div className="space-y-4">
      <p className="text-base font-semibold text-hrms-navy">{title}</p>
      <LeadsListToolbar
        search={search}
        onSearchChange={setSearch}
        statusValue={callStatusFilter}
        onStatusChange={setCallStatusFilter}
        statusOptions={callStatuses.map((item) => ({
          value: item.id,
          label: item.name,
        }))}
        priorityValue={priorityFilter}
        onPriorityChange={setPriorityFilter}
        priorityOptions={LEAD_PRIORITIES.map((item) => ({
          value: item,
          label: item,
        }))}
        actions={
          <>
            <LeadTaxonomyAddControls variant="toolbar" />
            <LeadCallStatusAddControls variant="toolbar" />
            <LeadSheetsImportControls variant="toolbar" hideSyncMeta />
          </>
        }
        meta={<LeadSheetsSyncMeta />}
        onOpenCreate={canCreateLeads ? onOpenCreate : undefined}
      />
      <div className={LEADS_TABLE_SHELL}>
        <table className="w-full min-w-[1100px] text-left text-sm">
          <thead className={LEADS_TABLE_THEAD}>
            <tr>
              <th className="px-4 py-3 font-medium">Company</th>
              <th className="px-4 py-3 font-medium">Mail id</th>
              <th className="px-4 py-3 font-medium">Contact Number</th>
              <th className="px-4 py-3 font-medium">Position</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Priority</th>
              <th className="px-4 py-3 font-medium">Owner</th>
              <th className="px-4 py-3 font-medium">Assigned by</th>
              {showActions ? <th className="px-4 py-3 font-medium">Actions</th> : null}
            </tr>
          </thead>
          <tbody>
            {filtered.map((lead, index) => (
              <tr
                key={lead.id}
                className={cn(LEADS_TABLE_ROW, index % 2 === 1 && LEADS_TABLE_ROW_ODD)}
                onClick={() => setSelectedLeadId(lead.id)}
              >
                <td className="px-4 py-3">
                  <p className="font-medium text-hrms-navy">{leadCompanyLabel(lead)}</p>
                </td>
                <td className="px-4 py-3 text-hrms-text-secondary">{lead.email || '—'}</td>
                <td className="px-4 py-3 text-hrms-text-secondary">{lead.phone || '—'}</td>
                <td className="px-4 py-3 text-hrms-text-secondary">{lead.position || '—'}</td>
                <td className="px-4 py-3">
                  <LeadCallStatusPill name={lead.callStatusName} />
                </td>
                <td className="px-4 py-3">
                  <LeadPriorityPill priority={lead.priority} />
                </td>
                <td className="px-4 py-3 text-hrms-text-secondary">
                  {lead.assignedEmployeeName ?? '—'}
                </td>
                <td className="px-4 py-3 text-hrms-text-secondary">
                  {lead.assignedByEmployeeName ?? '—'}
                </td>
                {showActions ? (
                  <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                    <LeadsListRowActions
                      leadLabel={leadCompanyLabel(lead)}
                      onAssign={() => setAssignLead(lead)}
                      onEdit={() => onOpenEdit(lead)}
                      onDelete={() => {
                        if (!canDeleteLeads) return
                        setDeleteTarget(lead)
                      }}
                      showMove={false}
                      showAssign={canAssignLeads}
                      showEdit={canEditLead}
                      showDelete={canDeleteLeads}
                    />
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-hrms-text-muted">
            No leads in this view.
          </p>
        ) : null}
      </div>
      {canAssignLeads ? (
        <AssignLeadDialog
          lead={assignLead}
          open={Boolean(assignLead)}
          onOpenChange={(open) => {
            if (!open) setAssignLead(null)
          }}
        />
      ) : null}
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

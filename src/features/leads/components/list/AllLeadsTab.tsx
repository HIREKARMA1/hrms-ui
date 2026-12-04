import { useEffect, useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import { EMPLOYEE_MAX_TAKE, useListEmployeesQuery } from '@/features/employees/api/employeesApi'
import { useAuthenticatedUser } from '@/features/auth/hooks/useAuthenticatedUser'

import { useListLeadCallStatusesQuery } from '../../api/leadCallStatusesApi'
import { LEAD_PRIORITIES } from '../../constants/leadOptions'
import { useLeads } from '../../hooks/useLeads'
import type { Lead, LeadPriority } from '../../types/lead'
import { leadCompanyLabel } from '../../utils/leadDisplay'
import { LeadCallStatusPill } from '../LeadCallStatusPill'
import { LeadDeleteConfirmDialog } from '../LeadDeleteConfirmDialog'
import { LeadPriorityPill } from '../LeadPriorityPill'
import {
  LeadSheetsImportControls,
  LeadSheetsSyncMeta,
} from '../LeadSheetsImportControls'
import { LeadCallStatusAddControls } from '../taxonomy/LeadCallStatusAddControls'
import {
  LEADS_TABLE_ROW,
  LEADS_TABLE_ROW_ODD,
  LEADS_TABLE_SHELL,
  LEADS_TABLE_THEAD,
} from '../shared/leadsUi'
import { AssignLeadDialog } from './AssignLeadDialog'
import { LeadsListRowActions } from './LeadsListRowActions'
import { LeadsListToolbar } from './LeadsListToolbar'

type AllLeadsTabProps = {
  onOpenCreate?: () => void
  onOpenEdit: (lead: Lead) => void
  canEditLead: boolean
  canDeleteLeads: boolean
  canAssignLeads?: boolean
}

export function AllLeadsTab({
  onOpenCreate,
  onOpenEdit,
  canEditLead,
  canDeleteLeads,
  canAssignLeads = false,
}: AllLeadsTabProps) {
  const {
    leads,
    setSelectedLeadId,
    deleteLead,
    listQuery,
    setListQuery,
    pagination,
    loading,
  } = useLeads()
  const showActions = canEditLead || canDeleteLeads || canAssignLeads
  const [search, setSearch] = useState(listQuery.search)
  const [callStatusFilter, setCallStatusFilter] = useState('All')
  const [assignLead, setAssignLead] = useState<Lead | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Lead | null>(null)
  const [deleting, setDeleting] = useState(false)
  const { user } = useAuthenticatedUser()
  const { data: callStatusesPage } = useListLeadCallStatusesQuery({ isActive: true })
  const callStatuses = callStatusesPage?.items ?? []
  const { data: employeesPage } = useListEmployeesQuery(
    { skip: 0, take: EMPLOYEE_MAX_TAKE },
    {
      skip:
        !listQuery.assignedEmployeeId ||
        !user?.permissions?.includes('employees:read'),
    },
  )
  const assigneeFilterLabel = useMemo(() => {
    const id = listQuery.assignedEmployeeId
    if (!id) return null
    const match = (employeesPage?.items ?? []).find((item) => item.server.id === id)
    if (!match) return id
    const name =
      `${match.profile.firstName} ${match.profile.lastName}`.trim() ||
      match.server.employeeCode
    return `${name} (${match.server.employeeCode})`
  }, [listQuery.assignedEmployeeId, employeesPage?.items])

  useEffect(() => {
    const handle = window.setTimeout(() => {
      if (search !== listQuery.search) {
        setListQuery({ search })
      }
    }, 300)
    return () => window.clearTimeout(handle)
  }, [search, listQuery.search, setListQuery])

  const filtered = useMemo(() => {
    if (callStatusFilter === 'All') return leads
    return leads.filter((lead) => lead.callStatusId === callStatusFilter)
  }, [leads, callStatusFilter])

  return (
    <div className="space-y-4">
      {listQuery.assignedEmployeeId ? (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-hrms-border bg-hrms-muted-bg/50 px-4 py-2 text-sm text-hrms-navy">
          <span>
            Filtered to assignee{' '}
            <span className="font-semibold">{assigneeFilterLabel}</span>
          </span>
          <Button
            type="button"
            variant="outline"
            className="h-8 px-3 text-xs"
            onClick={() => setListQuery({ assignedEmployeeId: undefined })}
          >
            Clear assignee filter
          </Button>
        </div>
      ) : null}
      <LeadsListToolbar
        search={search}
        onSearchChange={setSearch}
        statusValue={callStatusFilter}
        onStatusChange={setCallStatusFilter}
        statusOptions={callStatuses.map((item) => ({
          value: item.id,
          label: item.name,
        }))}
        priorityValue={listQuery.priority}
        onPriorityChange={(value) =>
          setListQuery({
            priority: value as LeadPriority | 'All',
          })
        }
        priorityOptions={LEAD_PRIORITIES.map((item) => ({
          value: item,
          label: item,
        }))}
        actions={
          <>
            <LeadCallStatusAddControls variant="toolbar" />
            <LeadSheetsImportControls variant="toolbar" hideSyncMeta />
          </>
        }
        meta={<LeadSheetsSyncMeta />}
        onOpenCreate={onOpenCreate}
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
        {!loading && filtered.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-hrms-text-muted">No leads match filters.</p>
        ) : null}
      </div>
      {pagination.totalPages > 1 ? (
        <div className="flex items-center justify-between gap-2 text-sm text-hrms-text-secondary">
          <span>
            Page {pagination.page} of {pagination.totalPages} · {pagination.total} total
          </span>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={pagination.page <= 1}
              onClick={() => setListQuery({ page: pagination.page - 1 })}
            >
              Previous
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => setListQuery({ page: pagination.page + 1 })}
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}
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

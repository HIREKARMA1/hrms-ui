import { useEffect, useMemo, useState } from 'react'

import { TablePagination } from '@/components/ui/table-pagination'
import { cn } from '@/lib/utils'
import { useAuthenticatedUser } from '@/features/auth/hooks/useAuthenticatedUser'
import { EMPLOYEE_MAX_TAKE, useListEmployeesQuery } from '@/features/employees/api/employeesApi'
import type { UserRole } from '@/features/leave/constants/userRoles'

import { useListLeadCallStatusesQuery } from '../../api/leadCallStatusesApi'
import { LEADS_MAX_LIMIT, LEADS_PAGE_SIZE } from '../../api/leadsApi'
import type { LeadsListScope } from '../../constants/leadsDemoActor'
import { LEAD_PRIORITIES } from '../../constants/leadOptions'
import { useLeadsScope } from '../../hooks/useLeadsScope'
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
    actorId,
    listQuery,
    setListQuery,
    pagination,
    loading,
  } = useLeadsScope(role, scope)
  const showActions = canEditLead || canDeleteLeads || canAssignLeads
  const showOwnerFilter = scope === 'team' || scope === 'org'
  const [search, setSearch] = useState(listQuery.search)
  const [callStatusFilter, setCallStatusFilter] = useState('All')
  const [assignLead, setAssignLead] = useState<Lead | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Lead | null>(null)
  const [deleting, setDeleting] = useState(false)
  const { user } = useAuthenticatedUser()
  const canListEmployees = Boolean(user?.permissions?.includes('employees:read'))
  const { data: callStatusesPage } = useListLeadCallStatusesQuery({ isActive: true })
  const callStatuses = callStatusesPage?.items ?? []
  const { data: employeesPage } = useListEmployeesQuery(
    { skip: 0, take: EMPLOYEE_MAX_TAKE },
    { skip: !showOwnerFilter || !canListEmployees },
  )

  useEffect(() => {
    if (scope === 'my' && actorId) {
      setListQuery({ assignedEmployeeId: actorId, page: 1 })
      return
    }
    if (scope === 'team' || scope === 'org') {
      setListQuery({ assignedEmployeeId: undefined, page: 1 })
    }
  }, [scope, actorId, setListQuery])

  useEffect(() => {
    const handle = window.setTimeout(() => {
      if (search !== listQuery.search) {
        setListQuery({ search })
      }
    }, 300)
    return () => window.clearTimeout(handle)
  }, [search, listQuery.search, setListQuery])

  const ownerOptions = useMemo(() => {
    return (employeesPage?.items ?? [])
      .map((item) => {
        const name =
          `${item.profile.firstName} ${item.profile.lastName}`.trim() ||
          item.server.employeeCode
        return {
          value: item.server.id,
          label: `${item.server.employeeCode} — ${name}`,
          code: item.server.employeeCode,
        }
      })
      .sort((a, b) => a.code.localeCompare(b.code))
  }, [employeesPage?.items])

  const filtered = useMemo(() => {
    if (callStatusFilter === 'All') return scopedLeads
    return scopedLeads.filter((lead) => lead.callStatusId === callStatusFilter)
  }, [scopedLeads, callStatusFilter])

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
        priorityValue={listQuery.priority}
        onPriorityChange={(value) =>
          setListQuery({ priority: value as LeadPriority | 'All' })
        }
        priorityOptions={LEAD_PRIORITIES.map((item) => ({
          value: item,
          label: item,
        }))}
        ownerValue={listQuery.assignedEmployeeId ?? 'All'}
        onOwnerChange={
          showOwnerFilter && canListEmployees
            ? (value) =>
                setListQuery({
                  assignedEmployeeId: value === 'All' ? undefined : value,
                })
            : undefined
        }
        ownerOptions={ownerOptions}
        ownerLabel="All employees (owner)"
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
        {!loading && filtered.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-hrms-text-muted">
            No leads in this view.
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <label className="flex items-center gap-2 text-sm text-hrms-text-secondary">
          <span className="whitespace-nowrap">Rows per page</span>
          <select
            className="h-9 rounded-xl border border-hrms-border bg-white px-3 text-sm text-hrms-navy"
            value={listQuery.limit}
            onChange={(event) => setListQuery({ limit: Number(event.target.value) })}
            aria-label="Rows per page"
          >
            {[LEADS_PAGE_SIZE, 50, LEADS_MAX_LIMIT]
              .filter((value, index, all) => all.indexOf(value) === index)
              .map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
          </select>
        </label>
        {pagination.totalPages > 0 ? (
          <TablePagination
            className="sm:ml-auto"
            page={pagination.page}
            totalPages={pagination.totalPages}
            total={pagination.total}
            itemLabel="leads"
            disabled={loading}
            onPageChange={(page) => setListQuery({ page })}
          />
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

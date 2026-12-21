import { ListChecks } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { TablePagination } from '@/components/ui/table-pagination'
import { cn } from '@/lib/utils'

import { EMPLOYEE_MAX_TAKE, useListEmployeesQuery } from '@/features/employees/api/employeesApi'
import { useAuthenticatedUser } from '@/features/auth/hooks/useAuthenticatedUser'

import { useListLeadCallStatusesQuery } from '../../api/leadCallStatusesApi'
import { LEADS_MAX_LIMIT, LEADS_PAGE_SIZE } from '../../api/leadsApi'
import { LEAD_PRIORITIES } from '../../constants/leadOptions'
import type { LeadAssignmentFilter } from '../../context/leadsContext'
import { useLeadSelection } from '../../hooks/useLeadSelection'
import { useLeads } from '../../hooks/useLeads'
import type { Lead, LeadPriority } from '../../types/lead'
import { leadCompanyLabel } from '../../utils/leadDisplay'
import { BulkAssignLeadsButton } from '../assign/BulkAssignLeadsDialog'
import { LeadStatusWithJd } from '../jd/LeadStatusWithJd'
import { LeadDeleteConfirmDialog } from '../LeadDeleteConfirmDialog'
import { LeadPriorityPill } from '../LeadPriorityPill'
import {
  LeadSheetsImportControls,
  LeadSheetsSyncMeta,
} from '../LeadSheetsImportControls'
import {
  LEADS_TABLE_ROW,
  LEADS_TABLE_ROW_ODD,
  LEADS_TABLE_SHELL,
  LEADS_TABLE_THEAD,
} from '../shared/leadsUi'
import { BulkCallStatusDialog } from './BulkCallStatusDialog'
import { LeadRowMenu } from './LeadRowMenu'
import { LeadsDrillFilterChips } from './LeadsDrillFilterChips'
import { LeadsListToolbar } from './LeadsListToolbar'
import { LeadsSelectionBar } from './LeadsSelectionBar'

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
  const showActions = canEditLead || canDeleteLeads
  const [search, setSearch] = useState(listQuery.search)
  const [callStatusFilter, setCallStatusFilter] = useState('All')
  const [deleteTarget, setDeleteTarget] = useState<Lead | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [statusDialogOpen, setStatusDialogOpen] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const { user } = useAuthenticatedUser()
  const canListEmployees = Boolean(user?.permissions?.includes('employees:read'))
  const { data: callStatusesPage } = useListLeadCallStatusesQuery({ isActive: true })
  const callStatuses = callStatusesPage?.items ?? []
  const { data: employeesPage } = useListEmployeesQuery(
    { skip: 0, take: EMPLOYEE_MAX_TAKE },
    { skip: !canListEmployees },
  )
  const ownerOptions = useMemo(() => {
    return (employeesPage?.items ?? [])
      .map((item) => {
        const name =
          `${item.profile.firstName} ${item.profile.lastName}`.trim() ||
          item.server.employeeCode
        return {
          value: item.server.id,
          label: `${item.server.employeeCode} — ${name}`,
          name,
          code: item.server.employeeCode,
        }
      })
      .sort((a, b) => a.code.localeCompare(b.code))
  }, [employeesPage?.items])
  const employeeName = (id: string) =>
    ownerOptions.find((item) => item.value === id)?.name ?? 'employee'

  useEffect(() => {
    const handle = window.setTimeout(() => {
      if (search !== listQuery.search) {
        setListQuery({ search })
      }
    }, 300)
    return () => window.clearTimeout(handle)
  }, [search, listQuery.search, setListQuery])

  useEffect(() => {
    if (!message) return
    const handle = window.setTimeout(() => setMessage(null), 5000)
    return () => window.clearTimeout(handle)
  }, [message])

  const filtered = useMemo(() => {
    if (callStatusFilter === 'All') return leads
    return leads.filter((lead) => lead.callStatusId === callStatusFilter)
  }, [leads, callStatusFilter])

  const selectableIds = useMemo(
    () => (canEditLead ? filtered.map((lead) => lead.id) : []),
    [filtered, canEditLead],
  )
  const selection = useLeadSelection(JSON.stringify([listQuery, callStatusFilter]), selectableIds)

  return (
    <div className="space-y-4">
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
        ownerValue={listQuery.assignedEmployeeId ?? 'All'}
        onOwnerChange={
          canListEmployees
            ? (value) =>
                setListQuery({
                  assignedEmployeeId: value === 'All' ? undefined : value,
                })
            : undefined
        }
        ownerOptions={ownerOptions}
        ownerLabel="All employees (owner)"
        assignmentValue={listQuery.assignment ?? 'All'}
        onAssignmentChange={(value) =>
          setListQuery({
            assignment: value === 'All' ? undefined : (value as LeadAssignmentFilter),
          })
        }
        actions={
          <>
            {canAssignLeads ? <BulkAssignLeadsButton /> : null}
            <LeadSheetsImportControls variant="toolbar" hideSyncMeta />
          </>
        }
        meta={<LeadSheetsSyncMeta />}
        onOpenCreate={onOpenCreate}
      />
      <LeadsDrillFilterChips
        query={listQuery}
        onChange={setListQuery}
        employeeName={employeeName}
      />
      <LeadsSelectionBar
        count={selection.selected.size}
        onClear={selection.clear}
        message={message}
      >
        <Button
          type="button"
          size="sm"
          className="h-8 gap-1.5"
          onClick={() => setStatusDialogOpen(true)}
        >
          <ListChecks className="size-3.5" aria-hidden />
          Change status
        </Button>
      </LeadsSelectionBar>
      <div className={LEADS_TABLE_SHELL}>
        <table className="w-full min-w-[1100px] text-left text-sm">
          <thead className={LEADS_TABLE_THEAD}>
            <tr>
              <th className="w-10 px-4 py-3">
                <Checkbox
                  checked={selection.allChecked}
                  disabled={selectableIds.length === 0}
                  onCheckedChange={(value) => selection.setAll(value === true)}
                  aria-label="Select all leads on this page"
                />
              </th>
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
                <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                  <Checkbox
                    checked={selection.selected.has(lead.id)}
                    disabled={!canEditLead}
                    onCheckedChange={(value) => selection.toggle(lead.id, value === true)}
                    aria-label={`Select ${leadCompanyLabel(lead)}`}
                  />
                </td>
                <td className="px-4 py-3">
                  <p className="font-medium text-hrms-navy">{leadCompanyLabel(lead)}</p>
                </td>
                <td className="px-4 py-3 text-hrms-text-secondary">{lead.email || '—'}</td>
                <td className="px-4 py-3 text-hrms-text-secondary">{lead.phone || '—'}</td>
                <td className="px-4 py-3 text-hrms-text-secondary">{lead.position || '—'}</td>
                <td className="px-4 py-3">
                  <LeadStatusWithJd lead={lead} />
                </td>
                <td className="px-4 py-3">
                  <LeadPriorityPill priority={lead.priority} />
                </td>
                <td className="px-4 py-3 text-hrms-text-secondary">
                  {lead.assignedEmployeeName ?? 'Unassigned'}
                </td>
                <td className="px-4 py-3 text-hrms-text-secondary">
                  {lead.assignedByEmployeeName ?? '—'}
                </td>
                {showActions ? (
                  <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                    <LeadRowMenu
                      lead={lead}
                      canEdit={canEditLead}
                      canDelete={canDeleteLeads}
                      onEdit={() => onOpenEdit(lead)}
                      onDelete={() => setDeleteTarget(lead)}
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
      {statusDialogOpen ? (
        <BulkCallStatusDialog
          leadIds={selection.selectedIds}
          onClose={() => setStatusDialogOpen(false)}
          onDone={(text) => {
            setMessage(text)
            selection.clear()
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

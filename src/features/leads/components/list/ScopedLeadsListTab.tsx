import { Hand, ListChecks } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { TablePagination } from '@/components/ui/table-pagination'
import { cn } from '@/lib/utils'
import { useAuthenticatedUser } from '@/features/auth/hooks/useAuthenticatedUser'
import { EMPLOYEE_MAX_TAKE, useListEmployeesQuery } from '@/features/employees/api/employeesApi'
import type { UserRole } from '@/features/leave/constants/userRoles'
import { getApiErrorMessage } from '@/services/api/errors'

import { useListLeadCallStatusesQuery } from '../../api/leadCallStatusesApi'
import { LEADS_MAX_LIMIT, LEADS_PAGE_SIZE, useClaimLeadsMutation } from '../../api/leadsApi'
import type { LeadsListScope } from '../../constants/leadsDemoActor'
import type { LeadAssignmentFilter } from '../../context/leadsContext'
import { LEAD_PRIORITIES } from '../../constants/leadOptions'
import { useLeadSelection } from '../../hooks/useLeadSelection'
import { useLeadsScope } from '../../hooks/useLeadsScope'
import type { Lead, LeadPriority } from '../../types/lead'
import { canChangeLeadStatus } from '../../utils/filterLeadsByScope'
import { leadCompanyLabel } from '../../utils/leadDisplay'
import { LEADS_POOL_PAGE_SIZE } from '../../utils/leadsTabListQuery'
import { BulkAssignLeadsButton } from '../assign/BulkAssignLeadsDialog'
import { LeadStatusWithJd } from '../jd/LeadStatusWithJd'
import { LeadDeleteConfirmDialog } from '../LeadDeleteConfirmDialog'
import { LeadPriorityPill } from '../LeadPriorityPill'
import {
  LeadSheetsImportControls,
  LeadSheetsSyncMeta,
} from '../LeadSheetsImportControls'
import { LeadTaxonomyAddControls } from '../taxonomy/LeadTaxonomyAddControls'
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

/** Most pool leads one "Take for me" may claim (server limit). */
const CLAIM_MAX = 50

type ScopedLeadsListTabProps = {
  role: UserRole
  scope: LeadsListScope
  title: string
  description?: string
  onOpenCreate?: () => void
  onOpenEdit: (lead: Lead) => void
}

export function ScopedLeadsListTab({
  role,
  scope,
  title,
  description,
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
  const isPool = scope === 'pool'
  const showActions = canEditLead || canDeleteLeads
  const showOwnerFilter = scope === 'team' || scope === 'org'
  const [search, setSearch] = useState(listQuery.search)
  const [callStatusFilter, setCallStatusFilter] = useState('All')
  const [deleteTarget, setDeleteTarget] = useState<Lead | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [statusDialogOpen, setStatusDialogOpen] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [claimError, setClaimError] = useState<string | null>(null)
  const [claimLeads, claimState] = useClaimLeadsMutation()
  const { user } = useAuthenticatedUser()
  const canListEmployees = Boolean(user?.permissions?.includes('employees:read'))
  const { data: callStatusesPage } = useListLeadCallStatusesQuery({ isActive: true })
  const callStatuses = callStatusesPage?.items ?? []
  const { data: employeesPage } = useListEmployeesQuery(
    { skip: 0, take: EMPLOYEE_MAX_TAKE },
    { skip: !canListEmployees },
  )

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

  const filtered = useMemo(() => {
    if (callStatusFilter === 'All') return scopedLeads
    return scopedLeads.filter((lead) => lead.callStatusId === callStatusFilter)
  }, [scopedLeads, callStatusFilter])

  const selectableIds = useMemo(
    () =>
      filtered
        .filter((lead) =>
          isPool
            ? !lead.assignedEmployeeId
            : canEditLead && canChangeLeadStatus(lead, actorId, canAssignLeads),
        )
        .map((lead) => lead.id),
    [filtered, isPool, canEditLead, actorId, canAssignLeads],
  )
  const selection = useLeadSelection(
    JSON.stringify([scope, listQuery, callStatusFilter]),
    selectableIds,
  )
  const selectable = new Set(selectableIds)

  async function handleClaim() {
    const leadIds = selection.selectedIds
    if (leadIds.length > CLAIM_MAX) {
      setClaimError(`Take at most ${CLAIM_MAX} leads at a time.`)
      return
    }
    setClaimError(null)
    try {
      const result = await claimLeads({ leadIds }).unwrap()
      setMessage(
        `${result.assigned} lead${result.assigned === 1 ? '' : 's'} added to My Leads` +
          (result.skipped > 0 ? ` (${result.skipped} already taken by others)` : ''),
      )
      selection.clear()
    } catch (cause) {
      setClaimError(getApiErrorMessage(cause, 'Could not take the leads.'))
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <p className="text-base font-semibold text-hrms-navy">{title}</p>
        {description ? (
          <p className="mt-0.5 text-sm text-hrms-text-secondary">{description}</p>
        ) : null}
      </div>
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
        assignmentValue={listQuery.assignment ?? 'All'}
        onAssignmentChange={
          isPool
            ? undefined
            : (value) =>
                setListQuery({
                  assignment: value === 'All' ? undefined : (value as LeadAssignmentFilter),
                })
        }
        actions={
          <>
            {canAssignLeads ? (
              <BulkAssignLeadsButton />
            ) : canEditLead && actorId ? (
              <BulkAssignLeadsButton selfEmployeeId={actorId} />
            ) : null}
            <LeadTaxonomyAddControls variant="toolbar" />
            <LeadSheetsImportControls variant="toolbar" hideSyncMeta />
          </>
        }
        meta={<LeadSheetsSyncMeta />}
        onOpenCreate={canCreateLeads ? onOpenCreate : undefined}
      />
      {showOwnerFilter ? (
        <LeadsDrillFilterChips
          query={listQuery}
          onChange={setListQuery}
          employeeName={employeeName}
        />
      ) : null}
      {claimError ? <p className="text-sm text-hrms-danger">{claimError}</p> : null}
      <LeadsSelectionBar
        count={selection.selected.size}
        onClear={selection.clear}
        onQuickSelect={isPool ? selection.selectFirst : undefined}
        message={message}
      >
        {isPool ? (
          <Button
            type="button"
            size="sm"
            className="h-8 gap-1.5"
            disabled={claimState.isLoading}
            onClick={() => void handleClaim()}
          >
            <Hand className="size-3.5" aria-hidden />
            {claimState.isLoading ? 'Taking…' : 'Take for me'}
          </Button>
        ) : (
          <Button
            type="button"
            size="sm"
            className="h-8 gap-1.5"
            onClick={() => setStatusDialogOpen(true)}
          >
            <ListChecks className="size-3.5" aria-hidden />
            Change status
          </Button>
        )}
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
              <th className="px-4 py-3 font-medium">{isPool ? 'Created by' : 'Owner'}</th>
              <th className="px-4 py-3 font-medium">{isPool ? 'Added' : 'Assigned by'}</th>
              {showActions && !isPool ? (
                <th className="px-4 py-3 font-medium">Actions</th>
              ) : null}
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
                    disabled={!selectable.has(lead.id)}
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
                  {isPool ? (
                    (lead.createdByEmployeeName ?? '—')
                  ) : (
                    <div className="flex flex-col items-start gap-1">
                      <span>{lead.assignedEmployeeName ?? 'Unassigned'}</span>
                      {scope === 'my' ? <LeadOwnershipChip lead={lead} actorId={actorId} /> : null}
                    </div>
                  )}
                </td>
                <td className="px-4 py-3 text-hrms-text-secondary">
                  {isPool
                    ? new Date(lead.createdAt).toLocaleDateString()
                    : (lead.assignedByEmployeeName ?? '—')}
                </td>
                {showActions && !isPool ? (
                  <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                    <LeadRowMenu
                      lead={lead}
                      canEdit={canEditLead && canChangeLeadStatus(lead, actorId, canAssignLeads)}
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
          <p className="px-4 py-8 text-center text-sm text-hrms-text-muted">
            {isPool ? 'No unassigned leads right now.' : 'No leads in this view.'}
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
            {[LEADS_PAGE_SIZE, LEADS_POOL_PAGE_SIZE, LEADS_MAX_LIMIT]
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

function LeadOwnershipChip({ lead, actorId }: { lead: Lead; actorId: string }) {
  const assigned = Boolean(actorId) && lead.assignedEmployeeId === actorId
  const created = Boolean(actorId) && lead.createdByEmployeeId === actorId
  if (!assigned && !created) return null
  const label = assigned && created ? 'Created & assigned' : assigned ? 'Assigned to me' : 'Created by me'
  return (
    <span
      className={cn(
        'rounded-full px-2 py-0.5 text-[11px] font-medium',
        assigned ? 'bg-emerald-50 text-emerald-700' : 'bg-sky-50 text-sky-700',
      )}
    >
      {label}
    </span>
  )
}

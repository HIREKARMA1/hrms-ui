/**
 * Pick several leads and one employee, then assign them in one go (POST /leads/assign/bulk).
 */

import { Search, UserPlus } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { EMPLOYEE_MAX_TAKE, useListEmployeesQuery } from '@/features/employees/api/employeesApi'
import {
  PayrollDialogBody,
  PayrollDialogCloseButton,
  PayrollDialogContent,
  PayrollDialogFooter,
  PayrollDialogHeader,
  PayrollDialogOverlay,
  PayrollDialogPortal,
  PayrollDialogRoot,
} from '@/features/payroll/components/shared/PayrollDialog'
import { cn } from '@/lib/utils'
import { getApiErrorMessage } from '@/services/api/errors'

import {
  LEADS_MAX_LIMIT,
  useBulkAssignLeadsMutation,
  useClaimLeadsMutation,
  useListLeadsQuery,
} from '../../api/leadsApi'
import { mapBackendLeadToUi } from '../../utils/mapLeadFromApi'
import { LEADS_QUICK_SELECT_COUNTS } from '../../utils/leadsTabListQuery'
import { leadCompanyLabel } from '../../utils/leadDisplay'
import { LeadCallStatusPill } from '../LeadCallStatusPill'
import { LEADS_DIALOG_HEADER_BAND, LEADS_DIALOG_SHELL, LEADS_TOOLBAR_CONTROL } from '../shared/leadsUi'

const selectClass =
  'mt-1 h-10 w-full rounded-xl border border-hrms-border bg-white px-3 text-sm text-hrms-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hrms-focus'

/** Most unassigned leads an employee may take for themselves in one go (server limit). */
const SELF_ASSIGN_MAX = 50

type BulkAssignLeadsDialogProps = {
  onClose: () => void
  onAssigned?: (message: string) => void
  /** Employee mode: only unassigned leads, assigned to this employee (POST /leads/claim). */
  selfEmployeeId?: string
}

/** Mount only while open so selections reset on every open. */
export function BulkAssignLeadsDialog({
  onClose,
  onAssigned,
  selfEmployeeId,
}: BulkAssignLeadsDialogProps) {
  const isSelf = Boolean(selfEmployeeId)
  const [employeeId, setEmployeeId] = useState(selfEmployeeId ?? '')
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [unassignedOnly, setUnassignedOnly] = useState(true)
  const [createdByMeOnly, setCreatedByMeOnly] = useState(true)
  const [selected, setSelected] = useState<Set<string>>(() => new Set())
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const handle = window.setTimeout(() => setSearch(searchInput.trim()), 300)
    return () => window.clearTimeout(handle)
  }, [searchInput])

  const { data: employeesPage, isLoading: employeesLoading } = useListEmployeesQuery(
    { skip: 0, take: EMPLOYEE_MAX_TAKE },
    { skip: isSelf },
  )
  const employees = useMemo(
    () =>
      (employeesPage?.items ?? [])
        .map((item) => ({
          id: item.server.id,
          code: item.server.employeeCode,
          name:
            `${item.profile.firstName} ${item.profile.lastName}`.trim() || item.server.employeeCode,
        }))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [employeesPage?.items],
  )

  const leadsQuery = useListLeadsQuery(
    isSelf
      ? {
          page: 1,
          limit: LEADS_MAX_LIMIT,
          search: search || undefined,
          view: 'pool',
          createdByEmployeeId: createdByMeOnly ? selfEmployeeId : undefined,
          sortOrder: 'asc',
        }
      : {
          page: 1,
          limit: LEADS_MAX_LIMIT,
          search: search || undefined,
          unassigned: unassignedOnly || undefined,
          sortOrder: unassignedOnly ? 'asc' : undefined,
        },
  )
  const oldestFirst = isSelf || unassignedOnly
  const leads = useMemo(
    () => (leadsQuery.data?.items ?? []).map(mapBackendLeadToUi),
    [leadsQuery.data?.items],
  )
  const total = leadsQuery.data?.pagination.total ?? 0

  const [bulkAssign, bulkState] = useBulkAssignLeadsMutation()
  const [claimLeads, claimState] = useClaimLeadsMutation()
  const assignState = isSelf ? claimState : bulkState

  const visibleIds = leads.map((lead) => lead.id)
  const selectedVisible = visibleIds.filter((id) => selected.has(id)).length
  const allVisibleChecked: boolean | 'indeterminate' =
    visibleIds.length > 0 && selectedVisible === visibleIds.length
      ? true
      : selectedVisible > 0
        ? 'indeterminate'
        : false

  const toggle = (id: string, checked: boolean) => {
    setSelected((current) => {
      const next = new Set(current)
      if (checked) next.add(id)
      else next.delete(id)
      return next
    })
  }

  const toggleAllVisible = (checked: boolean) => {
    setSelected((current) => {
      const next = new Set(current)
      for (const id of visibleIds) {
        if (checked) next.add(id)
        else next.delete(id)
      }
      return next
    })
  }

  async function handleAssign() {
    if (!employeeId) {
      setError('Select the employee to assign to.')
      return
    }
    if (selected.size === 0) {
      setError('Select at least one lead.')
      return
    }
    setError(null)
    if (isSelf) {
      if (selected.size > SELF_ASSIGN_MAX) {
        setError(`You can assign at most ${SELF_ASSIGN_MAX} leads to yourself at a time.`)
        return
      }
      try {
        const result = await claimLeads({ leadIds: [...selected] }).unwrap()
        onAssigned?.(
          `${result.assigned} lead${result.assigned === 1 ? '' : 's'} assigned to you` +
            (result.skipped > 0 ? ` (${result.skipped} already taken by others)` : ''),
        )
        onClose()
      } catch (cause) {
        setError(getApiErrorMessage(cause, 'Could not assign the leads.'))
      }
      return
    }
    try {
      const result = await bulkAssign({ leadIds: [...selected], employeeId }).unwrap()
      const employee = employees.find((row) => row.id === employeeId)
      onAssigned?.(
        `${result.assigned} lead${result.assigned === 1 ? '' : 's'} assigned to ${employee?.name ?? 'the employee'}` +
          (result.skipped > 0 ? ` (${result.skipped} already with them)` : ''),
      )
      onClose()
    } catch (cause) {
      setError(getApiErrorMessage(cause, 'Could not assign the leads.'))
    }
  }

  return (
    <PayrollDialogRoot open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <PayrollDialogPortal>
        <PayrollDialogOverlay />
        <PayrollDialogContent
          size="md"
          className={cn('flex max-h-[min(92vh,720px)] flex-col p-0', LEADS_DIALOG_SHELL)}
        >
          <div className={LEADS_DIALOG_HEADER_BAND}>
            <PayrollDialogHeader
              title={isSelf ? 'Assign leads to me' : 'Assign leads'}
              description={
                isSelf
                  ? `Pick unassigned leads (up to ${SELF_ASSIGN_MAX}) and assign them to yourself.`
                  : 'Select the leads, choose an employee and assign them together.'
              }
            />
          </div>
          <PayrollDialogBody className="flex min-h-0 flex-1 flex-col gap-3">
            {error ? <p className="text-sm text-hrms-danger">{error}</p> : null}
            {isSelf ? null : (
            <div>
              <Label htmlFor="bulk-assign-employee">Assign to</Label>
              <select
                id="bulk-assign-employee"
                className={selectClass}
                value={employeeId}
                disabled={employeesLoading || assignState.isLoading}
                onChange={(event) => setEmployeeId(event.target.value)}
              >
                <option value="">{employeesLoading ? 'Loading…' : 'Select employee'}</option>
                {employees.map((employee) => (
                  <option key={employee.id} value={employee.id}>
                    {employee.code} — {employee.name}
                  </option>
                ))}
              </select>
            </div>
            )}

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-hrms-text-muted" />
                <Input
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Search company, mail, phone…"
                  className="pl-9"
                  aria-label="Search leads"
                />
              </div>
              {isSelf ? (
                <label className="flex items-center gap-2 text-sm text-hrms-text-secondary">
                  <Checkbox
                    checked={createdByMeOnly}
                    onCheckedChange={(value) => setCreatedByMeOnly(value === true)}
                  />
                  Created by me only
                </label>
              ) : (
                <label className="flex items-center gap-2 text-sm text-hrms-text-secondary">
                  <Checkbox
                    checked={unassignedOnly}
                    onCheckedChange={(value) => setUnassignedOnly(value === true)}
                  />
                  Unassigned only
                </label>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-medium text-hrms-text-secondary">
                Quick select{oldestFirst ? ' (oldest first)' : ''}
              </span>
              {LEADS_QUICK_SELECT_COUNTS.map((count) => (
                <Button
                  key={count}
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 rounded-lg px-3"
                  disabled={visibleIds.length === 0}
                  onClick={() => setSelected(new Set(visibleIds.slice(0, count)))}
                >
                  {count}
                </Button>
              ))}
              {selected.size > 0 ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-8 px-2 text-hrms-text-secondary"
                  onClick={() => setSelected(new Set())}
                >
                  Clear
                </Button>
              ) : null}
            </div>

            <div className="min-h-[220px] flex-1 overflow-y-auto rounded-xl border border-hrms-border">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 z-10 bg-slate-50 text-xs text-hrms-text-muted">
                  <tr>
                    <th className="w-10 px-3 py-2">
                      <Checkbox
                        checked={allVisibleChecked}
                        disabled={visibleIds.length === 0}
                        onCheckedChange={(value) => toggleAllVisible(value === true)}
                        aria-label="Select all visible leads"
                      />
                    </th>
                    <th className="px-3 py-2 font-medium">Company</th>
                    <th className="px-3 py-2 font-medium">Position</th>
                    <th className="px-3 py-2 font-medium">{isSelf ? 'Created by' : 'Owner'}</th>
                    <th className="px-3 py-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {leads.map((lead) => (
                    <tr
                      key={lead.id}
                      className="cursor-pointer border-t border-hrms-border/70 hover:bg-slate-50"
                      onClick={() => toggle(lead.id, !selected.has(lead.id))}
                    >
                      <td className="px-3 py-2" onClick={(event) => event.stopPropagation()}>
                        <Checkbox
                          checked={selected.has(lead.id)}
                          onCheckedChange={(value) => toggle(lead.id, value === true)}
                          aria-label={`Select ${leadCompanyLabel(lead)}`}
                        />
                      </td>
                      <td className="px-3 py-2 font-medium text-hrms-navy">
                        {leadCompanyLabel(lead)}
                      </td>
                      <td className="px-3 py-2 text-hrms-text-secondary">{lead.position || '—'}</td>
                      <td className="px-3 py-2 text-hrms-text-secondary">
                        {isSelf
                          ? (lead.createdByEmployeeName ?? '—')
                          : (lead.assignedEmployeeName ?? 'Unassigned')}
                      </td>
                      <td className="px-3 py-2">
                        <LeadCallStatusPill name={lead.callStatusName} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {leadsQuery.isFetching && leads.length === 0 ? (
                <p className="px-4 py-8 text-center text-sm text-hrms-text-muted">Loading leads…</p>
              ) : !leadsQuery.isFetching && leads.length === 0 ? (
                <p className="px-4 py-8 text-center text-sm text-hrms-text-muted">
                  No leads match.
                </p>
              ) : null}
            </div>
            {total > leads.length ? (
              <p className="text-xs text-hrms-text-muted">
                Showing the first {leads.length} of {total} leads. Search to narrow the list.
              </p>
            ) : null}
          </PayrollDialogBody>
          <PayrollDialogFooter>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm text-hrms-text-secondary">{selected.size} selected</span>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={assignState.isLoading}
                  onClick={onClose}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  disabled={assignState.isLoading || selected.size === 0 || !employeeId}
                  onClick={() => void handleAssign()}
                >
                  {assignState.isLoading
                    ? 'Assigning…'
                    : `Assign ${selected.size} lead${selected.size === 1 ? '' : 's'}${isSelf ? ' to me' : ''}`}
                </Button>
              </div>
            </div>
          </PayrollDialogFooter>
          <PayrollDialogCloseButton />
        </PayrollDialogContent>
      </PayrollDialogPortal>
    </PayrollDialogRoot>
  )
}

/** Toolbar button that opens the bulk assign dialog (self-assign only when `selfEmployeeId`). */
export function BulkAssignLeadsButton({ selfEmployeeId }: { selfEmployeeId?: string } = {}) {
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  useEffect(() => {
    if (!message) return
    const handle = window.setTimeout(() => setMessage(null), 4000)
    return () => window.clearTimeout(handle)
  }, [message])

  return (
    <>
      <Button
        type="button"
        variant="outline"
        className={cn(LEADS_TOOLBAR_CONTROL, 'w-full gap-2 px-4 sm:w-auto')}
        onClick={() => setOpen(true)}
      >
        <UserPlus className="h-4 w-4" />
        Assign
      </Button>
      {message ? (
        <span className="text-sm whitespace-nowrap text-emerald-700">{message}</span>
      ) : null}
      {open ? (
        <BulkAssignLeadsDialog
          onClose={() => setOpen(false)}
          onAssigned={setMessage}
          selfEmployeeId={selfEmployeeId}
        />
      ) : null}
    </>
  )
}

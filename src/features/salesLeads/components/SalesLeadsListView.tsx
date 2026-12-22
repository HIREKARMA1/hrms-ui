import {
  Download,
  Filter,
  Loader2,
  Plus,
  Search,
  Upload,
  UserCog,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Skeleton } from '@/components/ui/skeleton'
import { TablePagination } from '@/components/ui/table-pagination'
import { APP_BANNER_ERROR, APP_EMPTY } from '@/components/design/appUi'
import {
  LEADS_FILTER_BAR,
  LEADS_FILTER_INPUT,
  LEADS_FILTER_SELECT,
  LEADS_SECONDARY_BUTTON,
  LEADS_TABLE_ROW,
  LEADS_TABLE_SHELL,
  LEADS_TABLE_THEAD,
} from '@/features/leads/components/shared/leadsUi'
import { downloadBlob } from '@/features/payroll/utils/downloadBlob'
import { getApiErrorMessage } from '@/services/api/errors'
import { cn } from '@/lib/utils'

import {
  SALES_LEADS_PAGE_SIZE,
  useExportSalesLeadsMutation,
  useGetSalesLeadAssigneesQuery,
  useListMySalesLeadsQuery,
  useListSalesLeadIdsMutation,
  useListSalesLeadsQuery,
} from '../api/salesLeadsApi'
import type {
  ListSalesLeadsArgs,
  SalesLead,
  SalesLeadFollowUpFilter,
  SalesLeadMeta,
  SalesLeadSort,
  SalesLeadStatus,
} from '../api/salesLeadsApi.types'
import { SALES_LEAD_STATUS_META, SALES_LEAD_STATUS_ORDER } from '../constants/salesLeadStatus'
import { localDateValue } from '../utils/salesLeadFormat'
import { SalesLeadRowActions } from './SalesLeadRowActions'
import { SalesLeadFollowUp, SalesLeadStatusBadge } from './SalesLeadStatusBadge'

type Mode = 'all' | 'my'

type Props = {
  mode: Mode
  meta: SalesLeadMeta
  /** Bumped by the page after an assignment so the selection is cleared. */
  selectionResetKey: number
  onOpenLead: (id: string) => void
  onCreate?: () => void
  onUpload?: () => void
  onAssign?: (leadIds: string[], anyAssigned: boolean) => void
  onEditLead?: (lead: SalesLead) => void
  onDeleteLead?: (lead: SalesLead) => void
  onChangeStatus?: (lead: SalesLead) => void
  canManageLead?: (lead: SalesLead) => boolean
  onNotify: (message: string, tone?: 'success' | 'error') => void
}

const FILTER_KEYS = [
  'search',
  'status',
  'assignment',
  'assignedEmployeeId',
  'departmentId',
  'followUp',
  'source',
  'batch',
  'open',
  'sort',
] as const

const EMPTY_SELECTION = new Map<string, SalesLead | null>()

function useDebounced<T>(value: T, delay = 350): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay)
    return () => window.clearTimeout(timer)
  }, [value, delay])
  return debounced
}

export function SalesLeadsListView({
  mode,
  meta,
  selectionResetKey,
  onOpenLead,
  onCreate,
  onUpload,
  onAssign,
  onEditLead,
  onDeleteLead,
  onChangeStatus,
  canManageLead,
  onNotify,
}: Props) {
  const [params, setParams] = useSearchParams()
  const [searchText, setSearchText] = useState(params.get('search') ?? '')
  const debouncedSearch = useDebounced(searchText.trim())
  const [selection, setSelection] = useState<{ key: string; map: Map<string, SalesLead | null> }>({
    key: '',
    map: new Map(),
  })

  const page = Math.max(1, Number(params.get('page')) || 1)
  const isAdmin = meta.scope === 'all'
  const canAssign = mode === 'all' && meta.capabilities.assign && Boolean(onAssign)

  const setParam = (key: string, value: string | null) => {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (value) next.set(key, value)
        else next.delete(key)
        if (key !== 'page') next.delete('page')
        return next
      },
      { replace: true },
    )
  }

  useEffect(() => {
    if ((params.get('search') ?? '') !== debouncedSearch) setParam('search', debouncedSearch || null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch])

  const query: ListSalesLeadsArgs = useMemo(
    () => ({
      page,
      limit: SALES_LEADS_PAGE_SIZE,
      search: params.get('search') || undefined,
      status: (params.get('status') as SalesLeadStatus) || undefined,
      followUp: (params.get('followUp') as SalesLeadFollowUpFilter) || undefined,
      sort: (params.get('sort') as SalesLeadSort) || (mode === 'my' ? 'followUp' : 'newest'),
      openOnly: params.get('open') === '1' || undefined,
      ...(mode === 'all'
        ? {
            assignment: (params.get('assignment') as 'assigned' | 'unassigned') || undefined,
            assignedEmployeeId: params.get('assignedEmployeeId') || undefined,
            departmentId: params.get('departmentId') || undefined,
            source: (params.get('source') as 'MANUAL' | 'BULK_UPLOAD') || undefined,
            uploadBatchId: params.get('batch') || undefined,
          }
        : {}),
    }),
    [params, page, mode],
  )

  const allQuery = useListSalesLeadsQuery(query, { skip: mode !== 'all' })
  const myQuery = useListMySalesLeadsQuery(query, { skip: mode !== 'my' })
  const { data, isLoading, isFetching, isError, error } = mode === 'all' ? allQuery : myQuery

  // Selection survives paging but is dropped when filters change or after an assignment.
  const selectionKey = JSON.stringify([
    selectionResetKey,
    query.search,
    query.status,
    query.assignment,
    query.assignedEmployeeId,
    query.departmentId,
    query.followUp,
    query.source,
    query.uploadBatchId,
    query.openOnly,
  ])
  const selected = selection.key === selectionKey ? selection.map : EMPTY_SELECTION
  const setSelected = (
    update: (prev: Map<string, SalesLead | null>) => Map<string, SalesLead | null>,
  ) => setSelection((prev) => ({ key: selectionKey, map: update(prev.key === selectionKey ? prev.map : new Map()) }))

  const { data: assignees = [] } = useGetSalesLeadAssigneesQuery(
    isAdmin && query.departmentId ? { departmentId: query.departmentId } : undefined,
    { skip: !canAssign },
  )
  const [fetchIds, idsState] = useListSalesLeadIdsMutation()
  const [exportLeads, exportState] = useExportSalesLeadsMutation()

  const items = useMemo(() => data?.items ?? [], [data])
  const total = data?.pagination.total ?? 0
  const pageAllSelected = items.length > 0 && items.every((item) => selected.has(item.id))
  const pageSomeSelected = items.some((item) => selected.has(item.id))
  const activeFilterCount = FILTER_KEYS.filter((key) => key !== 'sort' && key !== 'search' && params.get(key)).length

  function togglePage(checked: boolean) {
    setSelected((prev) => {
      const next = new Map(prev)
      for (const item of items) {
        if (checked) next.set(item.id, item)
        else next.delete(item.id)
      }
      return next
    })
  }

  function toggleOne(item: SalesLead) {
    setSelected((prev) => {
      const next = new Map(prev)
      if (next.has(item.id)) next.delete(item.id)
      else next.set(item.id, item)
      return next
    })
  }

  async function selectAllMatching() {
    try {
      const result = await fetchIds({ ...query, page: undefined, limit: undefined }).unwrap()
      setSelected((prev) => {
        const next = new Map(prev)
        for (const id of result.ids) if (!next.has(id)) next.set(id, null)
        return next
      })
      if (result.truncated) {
        onNotify(`Selected the first ${result.ids.length} of ${result.total} leads (bulk limit).`)
      }
    } catch (err) {
      onNotify(getApiErrorMessage(err, 'Could not select all leads.'), 'error')
    }
  }

  async function handleExport() {
    try {
      const blob = await exportLeads(query).unwrap()
      downloadBlob(blob, `sales-leads-${localDateValue(new Date())}.csv`)
    } catch (err) {
      onNotify(getApiErrorMessage(err, 'Export failed.'), 'error')
    }
  }

  function clearFilters() {
    setSearchText('')
    setParams(new URLSearchParams(), { replace: true })
  }

  const selectedIds = [...selected.keys()]
  const anySelectedAssigned =
    [...selected.values()].some((lead) => lead === null || Boolean(lead.assignedEmployee))

  const showDepartment = mode === 'all' && isAdmin
  const columnCount = (canAssign ? 1 : 0) + (mode === 'all' ? 6 : 5) + (showDepartment ? 1 : 0)

  return (
    <div className="space-y-4">
      <div className={cn(LEADS_FILTER_BAR, 'space-y-3')}>
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-hrms-text-muted"
              aria-hidden
            />
            <input
              type="search"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search name, phone, email, college, role…"
              className={LEADS_FILTER_INPUT}
              aria-label="Search leads"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {onCreate && meta.capabilities.create ? (
              <Button type="button" onClick={onCreate} className="h-10">
                <Plus className="size-4" aria-hidden />
                Add lead
              </Button>
            ) : null}
            {onUpload && meta.capabilities.bulkUpload ? (
              <Button type="button" variant="outline" className={cn(LEADS_SECONDARY_BUTTON, 'h-10')} onClick={onUpload}>
                <Upload className="size-4" aria-hidden />
                Bulk upload
              </Button>
            ) : null}
            {mode === 'all' && meta.capabilities.reports ? (
              <Button
                type="button"
                variant="outline"
                className={cn(LEADS_SECONDARY_BUTTON, 'h-10')}
                onClick={handleExport}
                disabled={exportState.isLoading || total === 0}
              >
                {exportState.isLoading ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                ) : (
                  <Download className="size-4" aria-hidden />
                )}
                Export CSV
              </Button>
            ) : null}
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <Filter className="hidden size-4 text-hrms-text-muted sm:block" aria-hidden />
          <select
            className={LEADS_FILTER_SELECT}
            value={params.get('status') ?? ''}
            onChange={(e) => setParam('status', e.target.value || null)}
            aria-label="Status"
          >
            <option value="">All statuses</option>
            {SALES_LEAD_STATUS_ORDER.map((status) => (
              <option key={status} value={status}>
                {SALES_LEAD_STATUS_META[status].label}
              </option>
            ))}
          </select>

          {mode === 'all' ? (
            <select
              className={LEADS_FILTER_SELECT}
              value={params.get('assignment') ?? ''}
              onChange={(e) => {
                setParam('assignment', e.target.value || null)
              }}
              aria-label="Assignment"
            >
              <option value="">Assigned &amp; unassigned</option>
              <option value="unassigned">Unassigned only</option>
              <option value="assigned">Assigned only</option>
            </select>
          ) : null}

          {mode === 'all' && canAssign && assignees.length ? (
            <select
              className={LEADS_FILTER_SELECT}
              value={params.get('assignedEmployeeId') ?? ''}
              onChange={(e) => setParam('assignedEmployeeId', e.target.value || null)}
              aria-label="Owner"
            >
              <option value="">Any owner</option>
              {assignees.map((row) => (
                <option key={row.id} value={row.id}>
                  {row.name}
                </option>
              ))}
            </select>
          ) : null}

          {showDepartment ? (
            <select
              className={LEADS_FILTER_SELECT}
              value={params.get('departmentId') ?? ''}
              onChange={(e) => {
                setParams(
                  (prev) => {
                    const next = new URLSearchParams(prev)
                    if (e.target.value) next.set('departmentId', e.target.value)
                    else next.delete('departmentId')
                    next.delete('assignedEmployeeId')
                    next.delete('page')
                    return next
                  },
                  { replace: true },
                )
              }}
              aria-label="Department"
            >
              <option value="">All departments</option>
              {meta.departments.map((department) => (
                <option key={department.id} value={department.id}>
                  {department.name}
                </option>
              ))}
            </select>
          ) : null}

          <select
            className={LEADS_FILTER_SELECT}
            value={params.get('followUp') ?? ''}
            onChange={(e) => setParam('followUp', e.target.value || null)}
            aria-label="Follow-up"
          >
            <option value="">Any follow-up</option>
            <option value="overdue">Overdue</option>
            <option value="today">Due today</option>
            <option value="upcoming">Upcoming</option>
            <option value="none">Not scheduled</option>
          </select>

          {mode === 'all' ? (
            <select
              className={LEADS_FILTER_SELECT}
              value={params.get('source') ?? ''}
              onChange={(e) => setParam('source', e.target.value || null)}
              aria-label="Source"
            >
              <option value="">Any source</option>
              <option value="MANUAL">Manual entry</option>
              <option value="BULK_UPLOAD">Bulk upload</option>
            </select>
          ) : null}

          <select
            className={LEADS_FILTER_SELECT}
            value={query.sort}
            onChange={(e) => setParam('sort', e.target.value)}
            aria-label="Sort"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="followUp">Next follow-up</option>
            <option value="lastActivity">Recent activity</option>
            <option value="name">Name A–Z</option>
          </select>

          <label className="inline-flex h-10 cursor-pointer items-center gap-2 px-1 text-sm text-hrms-navy">
            <Checkbox
              checked={params.get('open') === '1'}
              onCheckedChange={(value) => setParam('open', value === true ? '1' : null)}
            />
            Open only
          </label>

          {params.get('batch') ? (
            <span className="inline-flex h-8 items-center gap-1 rounded-full border border-hrms-border bg-hrms-muted-bg px-3 text-xs font-medium text-hrms-navy">
              From one upload
              <button
                type="button"
                className="rounded-full p-0.5 hover:bg-white"
                onClick={() => setParam('batch', null)}
                aria-label="Clear upload filter"
              >
                <X className="size-3" aria-hidden />
              </button>
            </span>
          ) : null}

          {activeFilterCount > 0 || searchText ? (
            <Button type="button" variant="ghost" size="sm" onClick={clearFilters} className="h-9 text-hrms-text-secondary">
              Clear filters
            </Button>
          ) : null}
        </div>
      </div>

      {canAssign && selected.size > 0 ? (
        <div className="flex flex-col gap-2 rounded-xl border border-hrms-primary/30 bg-[#F0FDFA] px-4 py-2.5 text-sm text-hrms-navy sm:flex-row sm:items-center sm:justify-between">
          <span>
            <strong>{selected.size}</strong> lead{selected.size === 1 ? '' : 's'} selected
            {pageAllSelected && selected.size < total ? (
              <>
                {' · '}
                <button
                  type="button"
                  className="font-semibold text-hrms-primary underline-offset-2 hover:underline disabled:opacity-60"
                  onClick={selectAllMatching}
                  disabled={idsState.isLoading}
                >
                  {idsState.isLoading ? 'Selecting…' : `Select all ${total.toLocaleString('en-IN')} matching`}
                </button>
              </>
            ) : null}
          </span>
          <div className="flex gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setSelected(() => new Map())}>
              Clear
            </Button>
            <Button type="button" size="sm" onClick={() => onAssign?.(selectedIds, anySelectedAssigned)}>
              <UserCog className="size-4" aria-hidden />
              Assign / distribute
            </Button>
          </div>
        </div>
      ) : null}

      {isError ? (
        <p className={APP_BANNER_ERROR}>{getApiErrorMessage(error, 'Could not load leads.')}</p>
      ) : null}

      <div className={cn(LEADS_TABLE_SHELL, isFetching && !isLoading && 'opacity-70 transition-opacity')}>
        <table className="w-full min-w-[960px] text-left text-sm">
          <thead className={LEADS_TABLE_THEAD}>
            <tr>
              {canAssign ? (
                <th className="w-10 px-3 py-2.5">
                  <Checkbox
                    checked={pageAllSelected ? true : pageSomeSelected ? 'indeterminate' : false}
                    onCheckedChange={(value) => togglePage(value === true)}
                    aria-label="Select page"
                  />
                </th>
              ) : null}
              <th className="px-3 py-2.5 font-medium">Lead</th>
              <th className="px-3 py-2.5 font-medium">Contact</th>
              {mode === 'my' ? <th className="px-3 py-2.5 font-medium">Interest</th> : null}
              <th className="px-3 py-2.5 font-medium">Status</th>
              {mode === 'all' ? <th className="px-3 py-2.5 font-medium">Owner</th> : null}
              {showDepartment ? <th className="px-3 py-2.5 font-medium">Department</th> : null}
              <th className="px-3 py-2.5 font-medium">Next follow-up</th>
              {mode === 'my' ? (
                <th className="px-3 py-2.5 font-medium">Last response</th>
              ) : (
                <th className="px-3 py-2.5 text-right font-medium">Action</th>
              )}
            </tr>
          </thead>
          <tbody>
            {isLoading
              ? Array.from({ length: 6 }).map((_, index) => (
                  <tr key={index} className="border-b border-hrms-border/40">
                    {Array.from({ length: columnCount }).map((__, cell) => (
                      <td key={cell} className="px-3 py-3">
                        <Skeleton className="h-4 w-full" />
                      </td>
                    ))}
                  </tr>
                ))
              : items.map((lead) => (
                  <tr
                    key={lead.id}
                    className={cn(LEADS_TABLE_ROW, selected.has(lead.id) && 'bg-hrms-muted-bg/50')}
                    onClick={() => onOpenLead(lead.id)}
                  >
                    {canAssign ? (
                      <td className="px-3 py-3" onClick={(e) => e.stopPropagation()}>
                        <Checkbox
                          checked={selected.has(lead.id)}
                          onCheckedChange={() => toggleOne(lead)}
                          aria-label={`Select ${lead.fullName}`}
                        />
                      </td>
                    ) : null}
                    <td className="px-3 py-3">
                      <p className="font-medium text-hrms-navy">{lead.fullName}</p>
                      <p className="max-w-[240px] truncate text-xs text-hrms-text-secondary">
                        {[lead.degree, lead.passoutYear, lead.college].filter(Boolean).join(' · ') || '—'}
                      </p>
                    </td>
                    <td className="px-3 py-3 text-xs text-hrms-text-secondary">
                      <p className="text-sm text-hrms-navy">{lead.phone ?? '—'}</p>
                      <p className="max-w-[200px] truncate">{lead.email}</p>
                    </td>
                    {mode === 'my' ? (
                      <td className="px-3 py-3 text-xs text-hrms-text-secondary">
                        <p className="max-w-[200px] truncate text-hrms-navy">{lead.interestedRoles ?? '—'}</p>
                        <p className="max-w-[200px] truncate">{lead.preferredLocation}</p>
                      </td>
                    ) : null}
                    <td className="px-3 py-3">
                      <SalesLeadStatusBadge status={lead.status} />
                    </td>
                    {mode === 'all' ? (
                      <td className="px-3 py-3">
                        {lead.assignedEmployee ? (
                          <>
                            <p className="text-sm text-hrms-navy">{lead.assignedEmployee.name}</p>
                            <p className="text-xs text-hrms-text-muted">{lead.assignedEmployee.employeeCode}</p>
                          </>
                        ) : (
                          <span className="inline-flex rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">
                            Unassigned
                          </span>
                        )}
                      </td>
                    ) : null}
                    {showDepartment ? (
                      <td className="px-3 py-3 text-xs text-hrms-text-secondary">{lead.department?.name ?? '—'}</td>
                    ) : null}
                    <td className="px-3 py-3">
                      <SalesLeadFollowUp value={lead.nextFollowUpAt} />
                    </td>
                    {mode === 'my' ? (
                      <td className="px-3 py-3 text-xs text-hrms-text-secondary">
                        <span className="line-clamp-2 max-w-[180px]">{lead.callResponse ?? '—'}</span>
                      </td>
                    ) : (
                      <td className="px-3 py-2 text-right" onClick={(e) => e.stopPropagation()}>
                        <SalesLeadRowActions
                          lead={lead}
                          manageable={canManageLead ? canManageLead(lead) : true}
                          canWork={meta.capabilities.work}
                          canAssign={canAssign}
                          onView={() => onOpenLead(lead.id)}
                          onEdit={meta.capabilities.update ? onEditLead : undefined}
                          onDelete={meta.capabilities.delete ? onDeleteLead : undefined}
                          onChangeStatus={onChangeStatus}
                          onAssign={onAssign ? () => onAssign([lead.id], Boolean(lead.assignedEmployee)) : undefined}
                        />
                      </td>
                    )}
                  </tr>
                ))}
          </tbody>
        </table>
        {!isLoading && items.length === 0 ? (
          <div className={cn(APP_EMPTY, 'rounded-none border-0')}>
            <p className="text-sm font-semibold text-hrms-navy">
              {mode === 'my' ? 'No leads assigned to you match these filters' : 'No leads match these filters'}
            </p>
            <p className="text-sm text-hrms-text-secondary">
              {activeFilterCount || searchText
                ? 'Try clearing some filters.'
                : mode === 'my'
                  ? 'Leads your manager assigns to you will appear here.'
                  : 'Add a lead or bulk upload the Sales sheet to get started.'}
            </p>
          </div>
        ) : null}
      </div>

      {data && data.pagination.totalPages > 1 ? (
        <TablePagination
          page={page}
          totalPages={data.pagination.totalPages}
          total={total}
          itemLabel="leads"
          onPageChange={(next) => setParam('page', String(next))}
        />
      ) : data && total > 0 ? (
        <p className="text-sm text-text-secondary">{total} lead{total === 1 ? '' : 's'}</p>
      ) : null}
    </div>
  )
}

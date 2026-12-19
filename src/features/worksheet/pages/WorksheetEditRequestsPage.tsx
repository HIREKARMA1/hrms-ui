import { Loader2, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useListDepartmentsQuery } from '@/features/organization/api/departmentsApi'
import { cn } from '@/lib/utils'

import {
  getWorksheetErrorMessage,
  useGetWorksheetEditRequestSummaryQuery,
  useListWorksheetEditRequestsQuery,
  useRejectWorksheetEditRequestMutation,
} from '../api/worksheetsApi'
import type { WorksheetEditRequest, WorksheetEditRequestTab } from '../api/worksheetsApi.types'
import { WorksheetEditRequestDialog } from '../components/WorksheetEditRequestDialog'
import { WorksheetEditRequestStatusBadge } from '../components/WorksheetEditRequestStatusBadge'
import { formatRequestDateTime, formatRequestDay } from '../utils/worksheetDisplay'
import { WorksheetEmployeeAvatar } from '../components/WorksheetEmployeeAvatar'

const ALL = 'ALL'

function statusDetail(request: WorksheetEditRequest) {
  if (request.status === 'APPROVED') return `Edit until ${formatRequestDateTime(request.editUntil)}`
  if (request.status === 'USED') return 'EOD submitted'
  if (request.status === 'EXPIRED') return 'Window closed without EOD'
  if (request.status === 'REJECTED') return request.reviewedByName ? `By ${request.reviewedByName}` : null
  return null
}

export function WorksheetEditRequestsPage() {
  const { pathname } = useLocation()
  const basePath = pathname.startsWith('/superadmin') ? '/superadmin/worksheet' : '/hradmin/worksheet'
  const [tab, setTab] = useState<WorksheetEditRequestTab>('PENDING')
  const [departmentId, setDepartmentId] = useState<string>(ALL)
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [openId, setOpenId] = useState<string | null>(null)
  const [message, setMessage] = useState<{ text: string; tone: 'ok' | 'error' } | null>(null)

  useEffect(() => {
    const handle = window.setTimeout(() => setSearch(searchInput.trim()), 300)
    return () => window.clearTimeout(handle)
  }, [searchInput])

  const filters = {
    departmentId: departmentId === ALL ? undefined : departmentId,
    search: search || undefined,
  }
  const list = useListWorksheetEditRequestsQuery({ status: tab, ...filters })
  const summary = useGetWorksheetEditRequestSummaryQuery(filters)
  const departments = useListDepartmentsQuery({ isActive: true, limit: 100, page: 1 })
  const [reject, rejectState] = useRejectWorksheetEditRequestMutation()

  const quickReject = async (request: WorksheetEditRequest) => {
    if (!window.confirm(`Reject the EOD edit request for ${formatRequestDay(request.workDate)}?`)) return
    try {
      await reject({ id: request.id }).unwrap()
      setMessage({ text: 'Request rejected', tone: 'ok' })
    } catch (error) {
      setMessage({ text: getWorksheetErrorMessage(error, 'Could not reject the request.'), tone: 'error' })
    }
  }

  const counts = summary.data
  const tabs: { value: WorksheetEditRequestTab; label: string; count?: number }[] = [
    { value: 'PENDING', label: 'Pending', count: counts?.tabs.pending },
    { value: 'APPROVED', label: 'Approved', count: counts?.tabs.approved },
    { value: 'REJECTED', label: 'Rejected', count: counts?.tabs.rejected },
    { value: 'ALL', label: 'All', count: counts?.tabs.all },
  ]
  const items = list.data?.items ?? []

  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-5">
      <div className="flex flex-wrap items-start gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy">EOD edit requests</h1>
          <p className="mt-1 text-sm text-text-secondary">
            Review requests to add or edit a missed EOD update.
          </p>
        </div>
        <Badge variant="success">Admin view</Badge>
        <Button type="button" variant="outline" size="sm" className="ml-auto" asChild>
          <Link to={`${basePath}/team`}>Back to worksheets</Link>
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: 'Pending', value: counts?.pending ?? 0, hint: 'Waiting for review', tone: 'text-[#B45309]' },
          { label: 'Approved', value: counts?.approvedThisMonth ?? 0, hint: 'This month', tone: 'text-[#047857]' },
          { label: 'Rejected', value: counts?.rejectedThisMonth ?? 0, hint: 'This month', tone: 'text-[#B91C1C]' },
          { label: 'Open edit windows', value: counts?.openWindows ?? 0, hint: 'Employees can still edit', tone: 'text-navy' },
        ].map((card) => (
          <div key={card.label} className="rounded-2xl border border-border-soft bg-white px-4 py-3 shadow-sm">
            <p className="text-xs text-text-secondary">{card.label}</p>
            <p className={cn('text-2xl font-bold', card.tone)}>{card.value}</p>
            <p className="text-[11px] text-text-secondary">{card.hint}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex flex-wrap rounded-xl bg-[#F2F4F7] p-1" role="tablist">
          {tabs.map((option) => (
            <button
              key={option.value}
              type="button"
              role="tab"
              aria-selected={tab === option.value}
              onClick={() => setTab(option.value)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors',
                tab === option.value ? 'bg-white text-[#0F766E] shadow-sm' : 'text-[#667085]',
              )}
            >
              {option.label}
              {option.count !== undefined ? (
                <span className="rounded-full bg-[#E4E7EC] px-1.5 text-[11px] text-[#344054]">
                  {option.count}
                </span>
              ) : null}
            </button>
          ))}
        </div>
        <Select value={departmentId} onValueChange={setDepartmentId}>
          <SelectTrigger className="h-10 w-[180px]">
            <SelectValue placeholder="All departments" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All departments</SelectItem>
            {(departments.data?.items ?? []).map((department) => (
              <SelectItem key={department.id} value={department.id}>
                {department.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <label className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            className="h-10 pl-9"
            value={searchInput}
            onChange={(event: React.ChangeEvent<HTMLInputElement>) => setSearchInput(event.target.value)}
            placeholder="Search employee or reason"
            aria-label="Search employee or reason"
          />
        </label>
      </div>

      {message ? (
        <p
          role="status"
          className={cn(
            'rounded-xl px-3 py-2 text-sm',
            message.tone === 'ok' ? 'bg-[#ECFDF5] text-[#047857]' : 'bg-red-50 text-red-700',
          )}
        >
          {message.text}
        </p>
      ) : null}

      <div className="overflow-hidden rounded-2xl border border-border-soft bg-white shadow-sm">
        {list.isLoading ? (
          <p className="flex items-center gap-2 p-6 text-sm text-text-secondary">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading requests…
          </p>
        ) : list.isError ? (
          <p className="p-6 text-sm text-red-700">
            {getWorksheetErrorMessage(list.error, 'Could not load requests.')}
          </p>
        ) : items.length === 0 ? (
          <p className="p-8 text-center text-sm text-text-secondary">No requests here.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-sm">
              <thead className="bg-[#F8FAFC] text-[11px] uppercase tracking-wide text-[#667085]">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold">Employee</th>
                  <th className="px-4 py-3 text-left font-semibold">EOD date</th>
                  <th className="px-4 py-3 text-left font-semibold">Reason</th>
                  <th className="px-4 py-3 text-left font-semibold">Requested on</th>
                  <th className="px-4 py-3 text-left font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((request) => {
                  const name = `${request.employee.firstName} ${request.employee.lastName}`.trim()
                  const detail = statusDetail(request)
                  return (
                    <tr key={request.id} className="border-t border-[#EEF0F4] align-middle">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <WorksheetEmployeeAvatar name={name} seed={request.employee.id} />
                          <div>
                            <p className="font-semibold text-navy">{name}</p>
                            <p className="text-[11px] text-text-secondary">
                              {request.employee.departmentName ?? request.employee.employeeCode}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-semibold text-navy">
                        {formatRequestDay(request.workDate)}
                      </td>
                      <td className="max-w-[260px] px-4 py-3 text-[#475467]">
                        <p className="line-clamp-3">{request.reason}</p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-[#475467]">
                        {formatRequestDateTime(request.createdAt)}
                      </td>
                      <td className="px-4 py-3">
                        <WorksheetEditRequestStatusBadge status={request.status} />
                        {detail ? <p className="mt-1 text-[11px] text-text-secondary">{detail}</p> : null}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {request.status === 'PENDING' ? (
                          <div className="flex justify-end gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="border-red-200 text-red-700 hover:bg-red-50"
                              disabled={rejectState.isLoading}
                              onClick={() => void quickReject(request)}
                            >
                              Reject
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              className="bg-[#0F766E] text-white hover:bg-[#115E59]"
                              onClick={() => setOpenId(request.id)}
                            >
                              Approve
                            </Button>
                          </div>
                        ) : (
                          <Button type="button" variant="outline" size="sm" onClick={() => setOpenId(request.id)}>
                            View
                          </Button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {openId ? (
        <WorksheetEditRequestDialog
          requestId={openId}
          onClose={() => setOpenId(null)}
          onDone={(text) => {
            setOpenId(null)
            setMessage({ text, tone: 'ok' })
          }}
        />
      ) : null}
    </div>
  )
}

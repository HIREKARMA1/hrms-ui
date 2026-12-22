import { Loader2, Search, UserMinus, Users, UserCheck } from 'lucide-react'
import { useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { APP_BANNER_ERROR, APP_BANNER_INFO } from '@/components/design/appUi'
import {
  LEADS_DIALOG_TAB_ACTIVE,
  LEADS_DIALOG_TAB_IDLE,
  LEADS_FILTER_SELECT,
  LEADS_SECONDARY_BUTTON,
} from '@/features/leads/components/shared/leadsUi'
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
import { getApiErrorMessage } from '@/services/api/errors'
import { cn } from '@/lib/utils'

import {
  useAssignSalesLeadsMutation,
  useDistributeSalesLeadsMutation,
  useGetSalesLeadAssigneesQuery,
} from '../api/salesLeadsApi'
import type { SalesLeadMeta } from '../api/salesLeadsApi.types'

type Mode = 'single' | 'distribute' | 'unassign'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  meta: SalesLeadMeta
  leadIds: string[]
  /** Hide "unassign" when none of the selected leads has an owner. */
  anyAssigned: boolean
  onDone: (message: string) => void
}

/** Equal split; the remainder goes to the first employees in the list. */
function equalSplit(total: number, employeeIds: string[]): Record<string, number> {
  if (!employeeIds.length) return {}
  const base = Math.floor(total / employeeIds.length)
  const remainder = total % employeeIds.length
  return Object.fromEntries(employeeIds.map((id, index) => [id, base + (index < remainder ? 1 : 0)]))
}

export function SalesLeadAssignDialog({
  open,
  onOpenChange,
  meta,
  leadIds,
  anyAssigned,
  onDone,
}: Props) {
  const isAdmin = meta.scope === 'all'
  const [mode, setMode] = useState<Mode>('single')
  const [departmentId, setDepartmentId] = useState('')
  const [search, setSearch] = useState('')
  const [singleId, setSingleId] = useState('')
  const [selected, setSelected] = useState<string[]>([])
  const [customCounts, setCustomCounts] = useState<Record<string, string>>({})
  const [useCustom, setUseCustom] = useState(false)
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | null>(null)

  const { data: assignees = [], isFetching } = useGetSalesLeadAssigneesQuery(
    isAdmin && departmentId ? { departmentId } : undefined,
    { skip: !open },
  )
  const [assign, assignState] = useAssignSalesLeadsMutation()
  const [distribute, distributeState] = useDistributeSalesLeadsMutation()

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return assignees
    return assignees.filter((row) =>
      [row.name, row.employeeCode, row.designation, row.department?.name]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term)),
    )
  }, [assignees, search])

  const total = leadIds.length
  const split = useMemo(() => equalSplit(total, selected), [total, selected])
  const customSum = selected.reduce((acc, id) => acc + (Number(customCounts[id]) || 0), 0)
  const saving = assignState.isLoading || distributeState.isLoading

  function toggle(id: string) {
    setSelected((prev) => (prev.includes(id) ? prev.filter((value) => value !== id) : [...prev, id]))
  }

  async function submit() {
    setError(null)
    try {
      if (mode === 'single') {
        if (!singleId) {
          setError('Choose an employee.')
          return
        }
        const result = await assign({ leadIds, employeeId: singleId, note: note.trim() || undefined }).unwrap()
        onDone(result.message ?? `${result.changed} leads assigned.`)
      } else if (mode === 'unassign') {
        const result = await assign({ leadIds, employeeId: null, note: note.trim() || undefined }).unwrap()
        onDone(result.message ?? `${result.changed} leads unassigned.`)
      } else {
        if (selected.length < 1) {
          setError('Select at least one employee to distribute to.')
          return
        }
        if (useCustom && customSum !== total) {
          setError(`Custom counts add up to ${customSum}; they must equal ${total}.`)
          return
        }
        const result = await distribute({
          leadIds,
          ...(useCustom
            ? {
                allocations: selected.map((id) => ({
                  employeeId: id,
                  count: Number(customCounts[id]) || 0,
                })),
              }
            : { employeeIds: selected }),
          note: note.trim() || undefined,
        }).unwrap()
        onDone(result.message ?? `${result.changed} leads distributed.`)
      }
      onOpenChange(false)
    } catch (err) {
      setError(getApiErrorMessage(err, 'Assignment failed.'))
    }
  }

  const tabs: Array<{ id: Mode; label: string; icon: typeof Users }> = [
    { id: 'single', label: 'One employee', icon: UserCheck },
    { id: 'distribute', label: 'Distribute', icon: Users },
    ...(anyAssigned ? [{ id: 'unassign' as const, label: 'Unassign', icon: UserMinus }] : []),
  ]

  return (
    <PayrollDialogRoot open={open} onOpenChange={onOpenChange}>
      <PayrollDialogPortal>
        <PayrollDialogOverlay />
        <PayrollDialogContent size="md">
          <PayrollDialogHeader
            title={`Assign ${total} lead${total === 1 ? '' : 's'}`}
            description="Assign to one employee, split evenly across a team, or set custom counts. Every change is recorded in the lead's assignment history."
          >
            <div className="mt-3 flex flex-wrap gap-1.5" role="tablist">
              {tabs.map((tab) => {
                const Icon = tab.icon
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={mode === tab.id}
                    className={cn(
                      'inline-flex items-center gap-1.5',
                      mode === tab.id ? LEADS_DIALOG_TAB_ACTIVE : LEADS_DIALOG_TAB_IDLE,
                    )}
                    onClick={() => {
                      setMode(tab.id)
                      setError(null)
                    }}
                  >
                    <Icon className="size-4" aria-hidden />
                    {tab.label}
                  </button>
                )
              })}
            </div>
          </PayrollDialogHeader>
          <PayrollDialogCloseButton />
          <PayrollDialogBody>
            {error ? <p className={APP_BANNER_ERROR}>{error}</p> : null}

            {mode === 'unassign' ? (
              <p className={APP_BANNER_INFO}>
                The selected leads go back to the unassigned pool of their department. Their status
                and activity history are kept.
              </p>
            ) : (
              <>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <div className="relative flex-1">
                    <Search
                      className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-hrms-text-muted"
                      aria-hidden
                    />
                    <Input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search employees"
                      className="h-10 pl-9"
                    />
                  </div>
                  {isAdmin ? (
                    <select
                      className={LEADS_FILTER_SELECT}
                      value={departmentId}
                      onChange={(e) => {
                        setDepartmentId(e.target.value)
                        setSingleId('')
                        setSelected([])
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
                </div>

                {mode === 'distribute' ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-hrms-border bg-hrms-page px-3 py-2 text-xs text-hrms-text-secondary">
                    <span>
                      {selected.length
                        ? `${selected.length} employee${selected.length === 1 ? '' : 's'} selected`
                        : 'Select the employees to share these leads'}
                      {useCustom && selected.length ? ` · ${customSum} / ${total} allocated` : ''}
                    </span>
                    <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-hrms-navy">
                      <Checkbox
                        checked={useCustom}
                        onCheckedChange={(value) => {
                          const next = value === true
                          setUseCustom(next)
                          if (next) {
                            setCustomCounts(
                              Object.fromEntries(
                                Object.entries(equalSplit(total, selected)).map(([id, count]) => [
                                  id,
                                  String(count),
                                ]),
                              ),
                            )
                          }
                        }}
                      />
                      Custom counts
                    </label>
                  </div>
                ) : null}

                <div className="max-h-[42vh] overflow-y-auto rounded-xl border border-hrms-border">
                  {isFetching && !assignees.length ? (
                    <p className="flex items-center gap-2 px-4 py-6 text-sm text-hrms-text-secondary">
                      <Loader2 className="size-4 animate-spin" aria-hidden /> Loading employees…
                    </p>
                  ) : filtered.length === 0 ? (
                    <p className="px-4 py-6 text-center text-sm text-hrms-text-secondary">
                      No active employees found.
                    </p>
                  ) : (
                    <ul className="divide-y divide-hrms-border/60">
                      {filtered.map((row) => {
                        const isChecked =
                          mode === 'single' ? singleId === row.id : selected.includes(row.id)
                        return (
                          <li
                            key={row.id}
                            className={cn(
                              'flex items-center gap-3 px-3 py-2.5',
                              isChecked && 'bg-hrms-muted-bg/60',
                            )}
                          >
                            <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                              {mode === 'single' ? (
                                <input
                                  type="radio"
                                  name="sales-lead-assignee"
                                  className="size-4 accent-[#0f766e]"
                                  checked={isChecked}
                                  onChange={() => setSingleId(row.id)}
                                />
                              ) : (
                                <Checkbox checked={isChecked} onCheckedChange={() => toggle(row.id)} />
                              )}
                              <span className="min-w-0">
                                <span className="block truncate text-sm font-medium text-hrms-navy">
                                  {row.name}
                                  <span className="ml-1.5 text-xs font-normal text-hrms-text-muted">
                                    {row.employeeCode}
                                  </span>
                                </span>
                                <span className="block truncate text-xs text-hrms-text-secondary">
                                  {[row.designation, row.department?.name].filter(Boolean).join(' · ')}
                                </span>
                              </span>
                            </label>
                            <span
                              className="shrink-0 rounded-lg bg-hrms-page px-2 py-1 text-xs text-hrms-text-secondary"
                              title={`${row.totalLeads} total leads`}
                            >
                              {row.openLeads} open
                            </span>
                            {mode === 'distribute' && isChecked ? (
                              useCustom ? (
                                <Input
                                  type="number"
                                  min={0}
                                  max={total}
                                  value={customCounts[row.id] ?? ''}
                                  onChange={(e) =>
                                    setCustomCounts((prev) => ({ ...prev, [row.id]: e.target.value }))
                                  }
                                  className="h-9 w-20 text-right"
                                  aria-label={`Leads for ${row.name}`}
                                />
                              ) : (
                                <span className="w-20 shrink-0 text-right text-sm font-semibold text-hrms-primary">
                                  +{split[row.id] ?? 0}
                                </span>
                              )
                            ) : null}
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </div>
                {isAdmin ? (
                  <p className="text-xs text-hrms-text-muted">
                    Leads move to the department of the employee they are assigned to.
                  </p>
                ) : null}
              </>
            )}

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-hrms-navy" htmlFor="sales-lead-assign-note">
                Note (optional)
              </label>
              <Textarea
                id="sales-lead-assign-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={2}
                maxLength={500}
                placeholder="Context for the assignee, e.g. priority campaign"
              />
            </div>
          </PayrollDialogBody>
          <PayrollDialogFooter className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              className={LEADS_SECONDARY_BUTTON}
              onClick={() => onOpenChange(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant={mode === 'unassign' ? 'danger' : 'default'}
              onClick={submit}
              disabled={saving || total === 0}
            >
              {saving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
              {mode === 'single' ? 'Assign' : mode === 'distribute' ? 'Distribute' : 'Unassign'}
            </Button>
          </PayrollDialogFooter>
        </PayrollDialogContent>
      </PayrollDialogPortal>
    </PayrollDialogRoot>
  )
}

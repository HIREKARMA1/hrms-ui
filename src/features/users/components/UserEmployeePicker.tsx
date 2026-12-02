/**
 * Searchable employee dropdown for User Management dialogs.
 * Uses GET /employees and GET /employees/search (employees:read).
 */
import { ChevronDown, Loader2 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  EMPLOYEE_MAX_TAKE,
  useListEmployeesQuery,
  useSearchEmployeesQuery,
} from '@/features/employees/api/employeesApi'
import type { EmployeeRecord } from '@/features/employees/api/employeeMappers'
import { cn } from '@/lib/utils'

const SEARCH_DEBOUNCE_MS = 350
const PAGE_SIZE = Math.min(50, EMPLOYEE_MAX_TAKE)

type UserEmployeePickerProps = {
  selectedEmployeeId?: string | null
  selectedLabel?: string
  onSelect: (record: EmployeeRecord) => void
  disabled?: boolean
  /** When true, only employees that already have a linked user are selectable. */
  requireLinkedUser?: boolean
  error?: boolean
}

export function UserEmployeePicker({
  selectedEmployeeId,
  selectedLabel,
  onSelect,
  disabled,
  requireLinkedUser = false,
  error,
}: UserEmployeePickerProps) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')

  useEffect(() => {
    const timer = window.setTimeout(() => setQuery(search.trim()), SEARCH_DEBOUNCE_MS)
    return () => window.clearTimeout(timer)
  }, [search])

  const listResult = useListEmployeesQuery(
    { skip: 0, take: PAGE_SIZE },
    { skip: Boolean(query) || !open },
  )
  const searchResult = useSearchEmployeesQuery(
    { q: query, skip: 0, take: PAGE_SIZE },
    { skip: !query || !open },
  )
  const active = query ? searchResult : listResult
  const rows = useMemo(() => {
    const items = active.data?.items ?? []
    if (!requireLinkedUser) return items
    return items.filter((row) => row.server.hasLoginAccount && row.server.linkedUserId)
  }, [active.data?.items, requireLinkedUser])

  const selectedInRows = rows.find((row) => row.server.id === selectedEmployeeId)
  const triggerText = selectedInRows
    ? `${selectedInRows.profile.firstName} ${selectedInRows.profile.lastName}`.trim() ||
      selectedInRows.profile.employeeId
    : selectedLabel
      ? selectedLabel
      : selectedEmployeeId
        ? 'Selected employee'
        : 'Search and select employee'

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          aria-invalid={error || undefined}
          disabled={disabled}
          className={cn(
            'w-full justify-between font-normal',
            !selectedEmployeeId && 'text-slate-500',
            error && 'border-red-300',
          )}
        >
          <span className="truncate">{triggerText}</span>
          <ChevronDown className="ml-2 h-4 w-4 shrink-0 text-slate-400" aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-[var(--radix-popover-trigger-width)] rounded-xl border border-border-soft bg-white p-2 shadow-lg"
        align="start"
      >
        <Input
          placeholder="Search name, code, or email…"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="mb-2"
          autoFocus
        />
        <div className="max-h-56 overflow-y-auto">
          {active.isFetching ? (
            <p className="flex items-center gap-2 p-3 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              Loading…
            </p>
          ) : rows.length === 0 ? (
            <p className="p-3 text-sm text-slate-500">
              {requireLinkedUser
                ? 'No employees with a linked user account found.'
                : 'No employee found.'}
            </p>
          ) : (
            <ul>
              {rows.map((record) => {
                const name =
                  `${record.profile.firstName} ${record.profile.lastName}`.trim() || 'Employee'
                const code = record.profile.employeeId
                const isSelected = record.server.id === selectedEmployeeId
                return (
                  <li key={record.server.id}>
                    <button
                      type="button"
                      className={cn(
                        'flex w-full flex-col gap-0.5 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-slate-50',
                        isSelected && 'bg-slate-100',
                      )}
                      onClick={() => {
                        onSelect(record)
                        setOpen(false)
                      }}
                    >
                      <span className="font-medium text-navy">{name}</span>
                      <span className="text-xs text-slate-500">
                        {code}
                        {record.server.linkedUserEmail
                          ? ` · ${record.server.linkedUserEmail}`
                          : ''}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}

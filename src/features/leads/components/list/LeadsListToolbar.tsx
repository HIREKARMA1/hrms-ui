import { Plus, Search } from 'lucide-react'
import type { ReactNode } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

import {
  LEADS_FILTER_BAR,
  LEADS_FILTER_INPUT,
  LEADS_FILTER_SELECT,
  LEADS_TOOLBAR_CONTROL,
} from '../shared/leadsUi'

type SelectOption = { value: string; label: string }

type LeadsListToolbarProps = {
  search: string
  onSearchChange: (value: string) => void
  searchPlaceholder?: string
  statusValue: string
  onStatusChange: (value: string) => void
  statusOptions: SelectOption[]
  priorityValue: string
  onPriorityChange: (value: string) => void
  priorityOptions: SelectOption[]
  /** Owner / assignee filter (employee id). Omit to hide. */
  ownerValue?: string
  onOwnerChange?: (employeeId: string) => void
  ownerOptions?: SelectOption[]
  ownerLabel?: string
  actions?: ReactNode
  meta?: ReactNode
  onOpenCreate?: () => void
  createLabel?: string
}

const filterSelectClass = cn(LEADS_FILTER_SELECT, LEADS_TOOLBAR_CONTROL)

export function LeadsListToolbar({
  search,
  onSearchChange,
  searchPlaceholder = 'Search by company, mail, phone…',
  statusValue,
  onStatusChange,
  statusOptions,
  priorityValue,
  onPriorityChange,
  priorityOptions,
  ownerValue,
  onOwnerChange,
  ownerOptions,
  ownerLabel = 'All employees',
  actions,
  meta,
  onOpenCreate,
  createLabel = 'Create lead',
}: LeadsListToolbarProps) {
  const showOwner = Boolean(onOwnerChange && ownerOptions)
  const showActionRow = Boolean(actions || onOpenCreate)

  return (
    <div className={cn(LEADS_FILTER_BAR, 'space-y-3')}>
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
        <div className="relative w-full min-w-0 lg:max-w-sm lg:flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-hrms-text-muted" />
          <Input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            className={cn(LEADS_FILTER_INPUT, LEADS_TOOLBAR_CONTROL)}
          />
        </div>

        <div
          className={cn(
            'grid grid-cols-2 gap-2',
            showOwner ? 'sm:grid-cols-3' : 'sm:grid-cols-2',
            'lg:flex lg:flex-nowrap lg:items-center',
          )}
        >
          <select
            className={filterSelectClass}
            value={statusValue}
            onChange={(e) => onStatusChange(e.target.value)}
            aria-label="Filter by status"
          >
            <option value="All">All statuses</option>
            {statusOptions.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>

          <select
            className={filterSelectClass}
            value={priorityValue}
            onChange={(e) => onPriorityChange(e.target.value)}
            aria-label="Filter by priority"
          >
            <option value="All">All priorities</option>
            {priorityOptions.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>

          {showOwner ? (
            <select
              className={cn(filterSelectClass, 'col-span-2 sm:col-span-1 sm:min-w-[12rem]')}
              value={ownerValue ?? 'All'}
              onChange={(e) => onOwnerChange!(e.target.value)}
              aria-label="Filter by employee owner"
            >
              <option value="All">{ownerLabel}</option>
              {ownerOptions!.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          ) : null}
        </div>
      </div>

      {showActionRow ? (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          {actions ? (
            <div className="flex w-full min-w-0 flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center lg:flex-nowrap">
              {actions}
            </div>
          ) : null}
          {onOpenCreate ? (
            <Button
              type="button"
              className={cn(
                LEADS_TOOLBAR_CONTROL,
                'w-full gap-2 px-4 sm:w-auto',
              )}
              onClick={onOpenCreate}
            >
              <Plus className="h-4 w-4" />
              {createLabel}
            </Button>
          ) : null}
        </div>
      ) : null}

      {meta ? (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 break-words border-t border-hrms-border/70 pt-2 text-xs text-hrms-text-muted">
          {meta}
        </div>
      ) : null}
    </div>
  )
}
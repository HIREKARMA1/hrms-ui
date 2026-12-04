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
  return (
    <div className={cn(LEADS_FILTER_BAR, 'space-y-3')}>
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[14rem] flex-1 basis-[16rem] sm:max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-hrms-text-muted" />
          <Input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            className={cn(LEADS_FILTER_INPUT, LEADS_TOOLBAR_CONTROL)}
          />
        </div>

        <select
          className={cn(LEADS_FILTER_SELECT, LEADS_TOOLBAR_CONTROL)}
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
          className={cn(LEADS_FILTER_SELECT, LEADS_TOOLBAR_CONTROL)}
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

        {onOwnerChange && ownerOptions ? (
          <select
            className={cn(LEADS_FILTER_SELECT, LEADS_TOOLBAR_CONTROL, 'min-w-[12rem]')}
            value={ownerValue ?? 'All'}
            onChange={(e) => onOwnerChange(e.target.value)}
            aria-label="Filter by employee owner"
          >
            <option value="All">{ownerLabel}</option>
            {ownerOptions.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        ) : null}

        {actions}

        {onOpenCreate ? (
          <Button
            type="button"
            className={cn(LEADS_TOOLBAR_CONTROL, 'ml-auto gap-2 px-4')}
            onClick={onOpenCreate}
          >
            <Plus className="h-4 w-4" />
            {createLabel}
          </Button>
        ) : null}
      </div>

      {meta ? (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-hrms-border/70 pt-2 text-xs text-hrms-text-muted">
          {meta}
        </div>
      ) : null}
    </div>
  )
}

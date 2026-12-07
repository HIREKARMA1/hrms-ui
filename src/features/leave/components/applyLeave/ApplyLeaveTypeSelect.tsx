import { useMemo } from 'react'

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'

import { formatLeaveDaysCount, formatLeaveTypeBalanceOptionLabel } from '../../utils/formatLeaveBalanceDisplay'
import {
  partitionApplyLeaveTypeOptions,
  type ApplyLeaveTypeOption,
} from '../../utils/applyLeaveTypeOptionsFromBalance'
import { LEAVE_DIALOG_SELECT } from '../shared/leaveUi'

type Row = ApplyLeaveTypeOption | { code: string; label: string; available: number | null }

type ApplyLeaveTypeSelectProps = {
  id?: string
  value: string
  options: ApplyLeaveTypeOption[]
  loading?: boolean
  disabled?: boolean
  onChange: (code: string) => void
  triggerClassName?: string
  demoOptions?: { code: string; label: string; available: number | null }[]
}

function isBalanceRow(item: Row): item is ApplyLeaveTypeOption {
  return 'used' in item && typeof item.used === 'number'
}

function triggerLabelFor(row: Row): string {
  const available = row.available ?? 0
  if (isBalanceRow(row)) {
    return formatLeaveTypeBalanceOptionLabel(row.label, available)
  }
  return available === null ? row.label : `${row.label} · ${available} day${available === 1 ? '' : 's'} left`
}

function BalanceSelectItem({ item }: { item: ApplyLeaveTypeOption }) {
  const subtitle = `${formatLeaveDaysCount(item.available)} available · Used ${item.used} · Pending ${item.pending}`
  return (
    <SelectItem key={item.code} value={item.code} textValue={item.label} className="py-2">
      <div className="flex flex-col gap-0.5 pr-6 text-left">
        <span className="text-sm font-medium text-hrms-navy">{item.label}</span>
        <span className="text-xs text-hrms-text-muted">{subtitle}</span>
      </div>
    </SelectItem>
  )
}

function DemoSelectItem({ item }: { item: { code: string; label: string; available: number | null } }) {
  const line2 =
    item.available === null
      ? 'Balance unknown'
      : `${formatLeaveDaysCount(item.available)} available`
  return (
    <SelectItem key={item.code} value={item.code} textValue={item.label} className="py-2">
      <div className="flex flex-col gap-0.5 pr-6 text-left">
        <span className="text-sm font-medium text-hrms-navy">{item.label}</span>
        <span className="text-xs text-hrms-text-muted">{line2}</span>
      </div>
    </SelectItem>
  )
}

export function ApplyLeaveTypeSelect({
  id,
  value,
  options,
  loading,
  disabled,
  onChange,
  triggerClassName,
  demoOptions,
}: ApplyLeaveTypeSelectProps) {
  const rows: Row[] = demoOptions ?? options
  const empty = rows.length === 0
  const placeholder = loading ? 'Loading leave balance…' : empty ? 'No leave types on balance' : 'Select leave type'

  const selectedRow = useMemo(() => rows.find((item) => item.code === value), [rows, value])
  const triggerText = selectedRow ? triggerLabelFor(selectedRow) : null

  const partitioned = useMemo(() => {
    if (demoOptions || options.length === 0) return null
    return partitionApplyLeaveTypeOptions(options)
  }, [demoOptions, options])

  return (
    <Select value={value || undefined} disabled={disabled || empty} onValueChange={onChange}>
      <SelectTrigger
        id={id}
        className={cn(LEAVE_DIALOG_SELECT, 'h-10 w-full min-w-0', triggerClassName)}
      >
        <SelectValue placeholder={placeholder} className="truncate">
          {triggerText ?? undefined}
        </SelectValue>
      </SelectTrigger>
      <SelectContent className="max-h-[min(18rem,50vh)]">
        {demoOptions
          ? demoOptions.map((item) => <DemoSelectItem key={item.code} item={item} />)
          : partitioned && (partitioned.withBalance.length > 0 || partitioned.withoutBalance.length > 0)
            ? (
                <>
                  {partitioned.withBalance.length > 0 ? (
                    <SelectGroup>
                      <SelectLabel className="text-[11px] font-semibold uppercase tracking-wide text-hrms-text-muted">
                        Available to use
                      </SelectLabel>
                      {partitioned.withBalance.map((item) => (
                        <BalanceSelectItem key={item.code} item={item} />
                      ))}
                    </SelectGroup>
                  ) : null}
                  {partitioned.withBalance.length > 0 && partitioned.withoutBalance.length > 0 ? (
                    <SelectSeparator />
                  ) : null}
                  {partitioned.withoutBalance.length > 0 ? (
                    <SelectGroup>
                      <SelectLabel className="text-[11px] font-semibold uppercase tracking-wide text-hrms-text-muted">
                        {partitioned.withBalance.length > 0 ? 'Other types (0 balance)' : 'Leave types'}
                      </SelectLabel>
                      {partitioned.withoutBalance.map((item) => (
                        <BalanceSelectItem key={item.code} item={item} />
                      ))}
                    </SelectGroup>
                  ) : null}
                </>
              )
            : options.map((item) => <BalanceSelectItem key={item.code} item={item} />)}
      </SelectContent>
    </Select>
  )
}
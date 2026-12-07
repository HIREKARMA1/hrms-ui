import { ChevronDown, Info } from 'lucide-react'

import { cn } from '@/lib/utils'

import type { LeaveEmployee } from '../../../types/employee'
import { LeaveDialogField } from '../../shared/LeaveDialogField'
import { LEAVE_DIALOG_SELECT } from '../../shared/leaveUi'
import { ApplyLeaveSectionTitle } from '../ApplyLeaveSectionTitle'

type OnBehalfEmployeeSectionProps = {
  options: LeaveEmployee[]
  value: string
  onChange: (employeeId: string) => void
  employee: LeaveEmployee
  submitterName?: string
  /** Compact row inside email compose chrome. */
  variant?: 'card' | 'inline'
}

const SECTION_CLASS = 'space-y-2.5 rounded-xl border border-hrms-border/70 bg-hrms-muted-bg/25 p-4'

export function OnBehalfEmployeeSection({
  options,
  value,
  onChange,
  employee,
  submitterName,
  variant = 'card',
}: OnBehalfEmployeeSectionProps) {
  if (variant === 'inline') {
    return (
      <div className="border-b border-hrms-border/60 px-4 py-2.5 sm:px-5">
        <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-x-3 gap-y-2">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-hrms-text-muted">
            On behalf
          </span>
          <div className="relative min-w-0">
            <select
              id="apply-for-employee"
              className={cn(LEAVE_DIALOG_SELECT, 'h-9 py-1.5 text-sm')}
              value={value}
              onChange={(event) => onChange(event.target.value)}
            >
              {options.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} · {item.department}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-hrms-text-muted"
              aria-hidden
            />
          </div>
        </div>
        {submitterName ? (
          <p className="mt-2 text-xs text-hrms-text-secondary">
            Recorded by <span className="font-semibold text-hrms-navy">{submitterName}</span> for{' '}
            <span className="font-semibold text-hrms-navy">{employee.name}</span>.
          </p>
        ) : null}
      </div>
    )
  }

  return (
    <section className={cn(SECTION_CLASS, 'mx-5 mt-4 sm:mx-6')}>
      <ApplyLeaveSectionTitle>Employee</ApplyLeaveSectionTitle>
      <div className="flex items-center gap-3 rounded-xl border border-hrms-border/80 bg-white px-3.5 py-3">
        <span
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-hrms-lavender text-sm font-semibold text-hrms-primary"
          aria-hidden
        >
          {initials(employee.name)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-hrms-navy">{employee.name}</p>
          <p className="truncate text-xs text-hrms-text-muted">{employee.department}</p>
        </div>
      </div>
      <LeaveDialogField label="Change employee" htmlFor="apply-for-employee">
        <div className="relative">
          <select
            id="apply-for-employee"
            className={LEAVE_DIALOG_SELECT}
            value={value}
            onChange={(event) => onChange(event.target.value)}
          >
            {options.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} · {item.department}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-hrms-text-muted"
            aria-hidden
          />
        </div>
      </LeaveDialogField>
      {submitterName ? (
        <p className="flex items-start gap-1.5 text-xs leading-snug text-hrms-text-secondary">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-hrms-primary" aria-hidden />
          <span>
            This request will be recorded by{' '}
            <span className="font-semibold text-hrms-navy">{submitterName}</span>.
          </span>
        </p>
      ) : null}
    </section>
  )
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}
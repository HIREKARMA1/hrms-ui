import { useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { DatePicker } from '@/components/ui/date-picker'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { EMPLOYEE_MAX_TAKE, useListEmployeesQuery } from '@/features/employees/api/employeesApi'
import { useListDepartmentsQuery } from '@/features/organization/api/departmentsApi'
import { cn } from '@/lib/utils'

import type { WfhDay, WfhDayBody, WfhScope } from '../types/wfh.types'

const SCOPES: { value: WfhScope; label: string; hint: string }[] = [
  { value: 'ALL', label: 'All employees', hint: 'Everyone works from home' },
  { value: 'DEPARTMENTS', label: 'Departments', hint: 'Only selected departments' },
  { value: 'EMPLOYEES', label: 'Employees', hint: 'Only selected people' },
]

type Props = {
  open: boolean
  initial: WfhDay | null
  saving: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (body: WfhDayBody) => void
}

export function WfhDayDialog({ open, initial, saving, onOpenChange, onSubmit }: Props) {
  const [date, setDate] = useState(initial?.date ?? '')
  const [reason, setReason] = useState(initial?.reason ?? '')
  const [scope, setScope] = useState<WfhScope>(initial?.scope ?? 'ALL')
  const [departmentIds, setDepartmentIds] = useState<string[]>(
    () => initial?.departments.map((d) => d.id) ?? [],
  )
  const [employeeIds, setEmployeeIds] = useState<string[]>(
    () => initial?.employees.map((e) => e.id) ?? [],
  )
  const [search, setSearch] = useState('')

  const departmentsQuery = useListDepartmentsQuery(
    { isActive: true, limit: 100, page: 1 },
    { skip: !open || scope !== 'DEPARTMENTS' },
  )
  const employeesQuery = useListEmployeesQuery(
    { skip: 0, take: EMPLOYEE_MAX_TAKE },
    { skip: !open || scope !== 'EMPLOYEES' },
  )

  const employeeOptions = useMemo(() => {
    const needle = search.trim().toLowerCase()
    return (employeesQuery.data?.items ?? [])
      .map((item) => ({
        id: item.server.id,
        code: item.server.employeeCode,
        name: `${item.profile.firstName} ${item.profile.lastName}`.trim(),
      }))
      .filter((option) => !needle || `${option.code} ${option.name}`.toLowerCase().includes(needle))
      .sort((a, b) => a.code.localeCompare(b.code))
  }, [employeesQuery.data?.items, search])

  const toggle = (list: string[], id: string) =>
    list.includes(id) ? list.filter((value) => value !== id) : [...list, id]

  const valid =
    Boolean(date) &&
    reason.trim().length >= 3 &&
    (scope !== 'DEPARTMENTS' || departmentIds.length > 0) &&
    (scope !== 'EMPLOYEES' || employeeIds.length > 0)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{initial ? 'Edit WFH day' : 'Mark WFH day'}</DialogTitle>
          <DialogDescription>
            On this day biometric punches are ignored. Employees check in and out once from the
            website.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="wfh-day-date">Date *</Label>
            <DatePicker id="wfh-day-date" value={date} onChange={setDate} popoverModal />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="wfh-day-reason">Reason *</Label>
            <Textarea
              id="wfh-day-reason"
              placeholder="e.g. Government advisory — heavy rain"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Applies to *</Label>
            <div className="grid gap-2 sm:grid-cols-3">
              {SCOPES.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setScope(option.value)}
                  className={cn(
                    'rounded-xl border px-3 py-2 text-left transition-colors',
                    scope === option.value
                      ? 'border-teal bg-teal/5 text-navy'
                      : 'border-border-soft text-text-secondary hover:bg-muted-bg',
                  )}
                >
                  <span className="block text-sm font-semibold">{option.label}</span>
                  <span className="block text-[11px]">{option.hint}</span>
                </button>
              ))}
            </div>
          </div>

          {scope === 'DEPARTMENTS' ? (
            <div className="max-h-56 space-y-2 overflow-y-auto rounded-xl border border-border-soft p-3">
              {departmentsQuery.isFetching ? (
                <p className="text-sm text-text-secondary">Loading departments…</p>
              ) : null}
              {(departmentsQuery.data?.items ?? []).map((department) => (
                <label key={department.id} className="flex items-center gap-2 text-sm text-navy">
                  <Checkbox
                    checked={departmentIds.includes(department.id)}
                    onCheckedChange={() => setDepartmentIds((list) => toggle(list, department.id))}
                  />
                  {department.name}
                </label>
              ))}
            </div>
          ) : null}

          {scope === 'EMPLOYEES' ? (
            <div className="space-y-2">
              <Input
                placeholder="Search by code or name"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              <p className="text-xs text-text-secondary">{employeeIds.length} selected</p>
              <div className="max-h-56 space-y-2 overflow-y-auto rounded-xl border border-border-soft p-3">
                {employeesQuery.isFetching ? (
                  <p className="text-sm text-text-secondary">Loading employees…</p>
                ) : null}
                {employeeOptions.map((employee) => (
                  <label key={employee.id} className="flex items-center gap-2 text-sm text-navy">
                    <Checkbox
                      checked={employeeIds.includes(employee.id)}
                      onCheckedChange={() => setEmployeeIds((list) => toggle(list, employee.id))}
                    />
                    <span className="font-medium">{employee.code}</span>
                    <span className="text-text-secondary">{employee.name}</span>
                  </label>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancel
          </Button>
          <Button
            className="bg-teal text-white hover:bg-teal/90"
            disabled={!valid || saving}
            onClick={() =>
              onSubmit({
                date,
                reason: reason.trim(),
                scope,
                departmentIds: scope === 'DEPARTMENTS' ? departmentIds : [],
                employeeIds: scope === 'EMPLOYEES' ? employeeIds : [],
              })
            }
          >
            {saving ? 'Saving…' : initial ? 'Save changes' : 'Mark WFH day'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

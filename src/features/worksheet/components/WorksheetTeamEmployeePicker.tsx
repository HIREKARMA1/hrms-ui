/**
 * Searchable employee combobox for team worksheets (mobile), same pattern as attendance reports.
 */
import { ChevronDown, Loader2 } from 'lucide-react'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'

import type { WorksheetEmployeeBrief } from '../api/worksheetsApi.types'
import { useWorksheetTeamEmployeePicker } from '../hooks/useWorksheetTeamEmployeePicker'

const controlClass =
  'h-10 w-full rounded-xl border border-[#E2E6EF] bg-white text-sm text-[#17213A] transition-colors hover:bg-[#F8FAFC] focus-visible:border-[#0F766E] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#0F766E] focus-visible:ring-2 focus-visible:ring-[#99F6E4]'

type WorksheetTeamEmployeePickerProps = {
  selectedEmployee?: WorksheetEmployeeBrief | null
  onSelect: (employee: WorksheetEmployeeBrief) => void
  disabled?: boolean
}

export function WorksheetTeamEmployeePicker({
  selectedEmployee,
  onSelect,
  disabled,
}: WorksheetTeamEmployeePickerProps) {
  const [open, setOpen] = useState(false)
  const { search, setSearch, rows, isFetching } = useWorksheetTeamEmployeePicker()

  const selectedInRows = rows.find((row) => row.id === selectedEmployee?.id)
  const triggerName = selectedInRows ?? selectedEmployee
  const triggerText = triggerName
    ? `${triggerName.firstName} ${triggerName.lastName}`.trim() || triggerName.employeeCode
    : 'Select employee'

  return (
    <div className="lg:hidden">
      <label className="mb-1.5 block text-[12.5px] font-semibold text-[#667085]">
        Employee roster
      </label>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            disabled={disabled}
            className={cn(
              controlClass,
              'justify-between px-3 font-normal shadow-none',
              !selectedEmployee && 'text-[#98A2B3]',
            )}
          >
            <span className="truncate">{triggerText}</span>
            <ChevronDown className="ml-2 h-4 w-4 shrink-0 text-[#98A2B3]" aria-hidden />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="w-[min(100vw-2rem,320px)] rounded-xl border border-[#E2E6EF] bg-white p-2 shadow-[0_12px_32px_rgba(23,33,58,0.16)]"
          align="start"
        >
          <Input
            placeholder="Search name or code…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className={cn(controlClass, 'mb-2 border-[#0F766E] ring-2 ring-[#99F6E4]')}
          />
          <div className="max-h-56 overflow-y-auto">
            {isFetching ? (
              <p className="flex items-center gap-2 p-3 text-sm text-[#667085]">
                <Loader2 className="h-4 w-4 animate-spin text-[#0F766E]" aria-hidden />
                Loading…
              </p>
            ) : rows.length === 0 ? (
              <p className="p-3 text-sm text-[#667085]">No employee found</p>
            ) : (
              <ul>
                {rows.map((employee) => {
                  const name =
                    `${employee.firstName} ${employee.lastName}`.trim() || 'Employee'
                  const isSelected = employee.id === selectedEmployee?.id
                  return (
                    <li key={employee.id}>
                      <button
                        type="button"
                        className={cn(
                          'flex w-full flex-col gap-0.5 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-[#F0FDFA]',
                          isSelected && 'bg-[#F0FDFA]',
                        )}
                        onClick={() => {
                          onSelect(employee)
                          setOpen(false)
                        }}
                      >
                        <span className="font-medium text-[#17213A]">{name}</span>
                        <span className="text-[12px] text-[#667085]">
                          {employee.employeeCode}
                          {employee.departmentName ? ` · ${employee.departmentName}` : ''}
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
    </div>
  )
}
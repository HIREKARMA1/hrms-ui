/**
 * Shadcn-style month picker. Stores values as YYYY-MM for payroll month APIs.
 */
import { format, isValid, parse } from 'date-fns'
import { Calendar as CalendarIcon } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'

type MonthPickerProps = {
  value: string
  onChange: (next: string) => void
  disabled?: boolean
  placeholder?: string
  id?: string
  className?: string
}

function parseYearMonth(value: string): Date | undefined {
  if (!/^\d{4}-\d{2}$/.test(value)) return undefined
  const date = parse(`${value}-01`, 'yyyy-MM-dd', new Date())
  return isValid(date) ? date : undefined
}

function toYearMonth(date: Date): string {
  return format(date, 'yyyy-MM')
}

export function MonthPicker({
  value,
  onChange,
  disabled = false,
  placeholder = 'Pick a month',
  id,
  className,
}: MonthPickerProps) {
  const [open, setOpen] = useState(false)
  const selected = useMemo(() => parseYearMonth(value), [value])
  const startMonth = useMemo(() => new Date(2020, 0), [])
  const endMonth = useMemo(() => new Date(new Date().getFullYear() + 3, 11), [])
  const [month, setMonth] = useState<Date>(() => parseYearMonth(value) ?? new Date())

  useEffect(() => {
    const next = parseYearMonth(value)
    if (!next) return
    setMonth((prev) => (toYearMonth(prev) === value ? prev : next))
  }, [value])

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          disabled={disabled}
          className={cn(
            'h-10 w-full justify-start rounded-xl border-hrms-border bg-white px-3 text-left font-normal',
            !selected && 'text-hrms-text-secondary',
            className,
          )}
        >
          <CalendarIcon className="mr-2 h-4 w-4 shrink-0 text-hrms-text-muted" />
          {selected ? format(selected, 'MMM yyyy') : placeholder}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          month={month}
          onMonthChange={setMonth}
          selected={selected}
          captionLayout="dropdown"
          startMonth={startMonth}
          endMonth={endMonth}
          onSelect={(date) => {
            if (!date) return
            onChange(toYearMonth(date))
            setOpen(false)
          }}
        />
      </PopoverContent>
    </Popover>
  )
}

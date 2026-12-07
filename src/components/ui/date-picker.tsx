import { format, isValid, parse } from 'date-fns'
import { Calendar as CalendarIcon } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'

type DatePickerShared = {
  disabled?: boolean
  placeholder?: string
  /** When set, dates after this (YYYY-MM-DD) cannot be selected. */
  maxDate?: string
  /** When set, dates before this (YYYY-MM-DD) cannot be selected. */
  minDate?: string
  id?: string
  /**
   * Traps focus so the calendar does not sit under neighbouring fields.
   * Ignored for birthDate pickers (month/year selects need a non-modal popover).
   */
  popoverModal?: boolean
  /** Month/year dropdowns — use for date of birth and other far-past dates. */
  birthDate?: boolean
  className?: string
}

type SingleDatePickerProps = DatePickerShared & {
  mode?: 'single'
  value: string
  onChange: (next: string) => void
  values?: never
  onValuesChange?: never
}

type MultipleDatePickerProps = DatePickerShared & {
  mode: 'multiple'
  values: string[]
  onValuesChange: (next: string[]) => void
  value?: never
  onChange?: never
}

export type DatePickerProps = SingleDatePickerProps | MultipleDatePickerProps

function parseIsoDate(value: string): Date | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined
  const date = parse(value, 'yyyy-MM-dd', new Date())
  return isValid(date) ? date : undefined
}

function toIsoDate(date: Date): string {
  return format(date, 'yyyy-MM-dd')
}

function monthPageForValue(value: string | undefined, birthDate: boolean): Date {
  const parsed = value ? parseIsoDate(value) : undefined
  if (parsed) return parsed
  if (birthDate) return new Date(1990, 0)
  return new Date()
}

function defaultNearRange() {
  const now = new Date()
  return {
    start: new Date(now.getFullYear() - 15, 0),
    end: new Date(now.getFullYear() + 5, 11),
  }
}

function formatMultiLabel(values: string[]): string {
  if (values.length === 0) return ''
  const sorted = [...values].sort()
  if (sorted.length === 1) {
    const only = parseIsoDate(sorted[0])
    return only ? format(only, 'dd MMM yyyy') : sorted[0]
  }
  if (sorted.length === 2) {
    const a = parseIsoDate(sorted[0])
    const b = parseIsoDate(sorted[1])
    if (a && b) return `${format(a, 'dd MMM')} · ${format(b, 'dd MMM yyyy')}`
  }
  const first = parseIsoDate(sorted[0])
  const last = parseIsoDate(sorted[sorted.length - 1])
  if (first && last) {
    return `${sorted.length} dates · ${format(first, 'dd MMM')} – ${format(last, 'dd MMM yyyy')}`
  }
  return `${sorted.length} dates selected`
}

/** Shadcn-style date picker that stores values as YYYY-MM-DD for the API. */
export function DatePicker(props: DatePickerProps) {
  const {
    disabled = false,
    placeholder = 'Pick a date',
    maxDate,
    minDate,
    id,
    popoverModal = false,
    birthDate = false,
    className,
  } = props

  const isMultiple = props.mode === 'multiple'
  const singleValue = !isMultiple ? props.value : ''
  const multiValues = isMultiple ? props.values : []

  const [open, setOpen] = useState(false)
  const selectedSingle = useMemo(() => parseIsoDate(singleValue), [singleValue])
  const selectedMultiple = useMemo(
    () =>
      multiValues
        .map(parseIsoDate)
        .filter((date): date is Date => Boolean(date)),
    [multiValues],
  )
  const max = useMemo(() => (maxDate ? parseIsoDate(maxDate) : undefined), [maxDate])
  const min = useMemo(() => (minDate ? parseIsoDate(minDate) : undefined), [minDate])
  const nearRange = useMemo(() => defaultNearRange(), [])

  const startMonth = useMemo(() => {
    if (min) return min
    if (birthDate) return new Date(1950, 0)
    return nearRange.start
  }, [min, birthDate, nearRange.start])

  const endMonth = useMemo(() => {
    if (max) return max
    if (birthDate) return new Date()
    return nearRange.end
  }, [max, birthDate, nearRange.end])

  const anchorValue = isMultiple
    ? [...multiValues].sort().at(-1)
    : singleValue

  const [month, setMonth] = useState<Date>(() =>
    monthPageForValue(anchorValue, birthDate),
  )

  useEffect(() => {
    if (!anchorValue) return
    const next = parseIsoDate(anchorValue)
    if (!next) return
    setMonth((prev) => (toIsoDate(prev) === anchorValue ? prev : next))
  }, [anchorValue])

  const handleOpenChange = (next: boolean) => {
    setOpen(next)
    if (next) {
      setMonth(monthPageForValue(anchorValue, birthDate))
    }
  }

  const disabledDays = useMemo(
    () => [...(max ? [{ after: max }] : []), ...(min ? [{ before: min }] : [])],
    [max, min],
  )

  const captionLayout = birthDate ? 'dropdown' : 'label'
  const popoverUsesModal = popoverModal && !birthDate

  const label = isMultiple
    ? formatMultiLabel(multiValues)
    : selectedSingle
      ? format(selectedSingle, 'dd MMM yyyy')
      : ''

  return (
    <Popover open={open} onOpenChange={handleOpenChange} modal={popoverUsesModal}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          disabled={disabled}
          className={cn(
            'h-10 w-full justify-start px-3 text-left font-normal',
            !label && 'text-text-secondary',
            className,
          )}
        >
          <CalendarIcon className="mr-2 h-4 w-4 shrink-0 opacity-60" />
          <span className="truncate">{label || placeholder}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className={cn(
          'w-auto p-0',
          birthDate ? 'z-[120] overflow-visible' : 'z-[100]',
        )}
        align="start"
        sideOffset={4}
        onOpenAutoFocus={(event) => {
          if (birthDate) event.preventDefault()
        }}
      >
        {isMultiple ? (
          <div className="space-y-2 p-2">
            <Calendar
              mode="multiple"
              month={month}
              onMonthChange={setMonth}
              selected={selectedMultiple}
              captionLayout={captionLayout}
              startMonth={startMonth}
              endMonth={endMonth}
              disabled={disabledDays}
              onSelect={(dates) => {
                const next = (dates ?? [])
                  .map(toIsoDate)
                  .sort((a, b) => a.localeCompare(b))
                props.onValuesChange(next)
              }}
            />
            <div className="flex items-center justify-between gap-2 border-t border-border-soft px-2 pt-2 pb-1">
              <p className="text-xs text-text-secondary">
                {multiValues.length === 0
                  ? 'Click dates to select'
                  : `${multiValues.length} selected`}
              </p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-8"
                  onClick={() => props.onValuesChange([])}
                  disabled={multiValues.length === 0}
                >
                  Clear
                </Button>
                <Button
                  type="button"
                  size="sm"
                  className="h-8 bg-brand-500 hover:bg-brand-600"
                  onClick={() => setOpen(false)}
                >
                  Done
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <Calendar
            mode="single"
            month={month}
            onMonthChange={setMonth}
            selected={selectedSingle}
            captionLayout={captionLayout}
            startMonth={startMonth}
            endMonth={endMonth}
            disabled={disabledDays}
            onSelect={(date) => {
              props.onChange(date ? toIsoDate(date) : '')
              setOpen(false)
            }}
          />
        )}
      </PopoverContent>
    </Popover>
  )
}

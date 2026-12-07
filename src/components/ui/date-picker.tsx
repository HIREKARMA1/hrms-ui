import { format, isValid, parse } from 'date-fns'

import { Calendar as CalendarIcon } from 'lucide-react'

import { useEffect, useMemo, useState } from 'react'



import { Button } from '@/components/ui/button'

import { Calendar } from '@/components/ui/calendar'

import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'

import { cn } from '@/lib/utils'



type DatePickerProps = {

  value: string

  onChange: (next: string) => void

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



function parseIsoDate(value: string): Date | undefined {

  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined

  const date = parse(value, 'yyyy-MM-dd', new Date())

  return isValid(date) ? date : undefined

}



function toIsoDate(date: Date): string {

  return format(date, 'yyyy-MM-dd')

}



function monthPageForValue(value: string, birthDate: boolean): Date {

  const parsed = parseIsoDate(value)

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



/** Shadcn-style date picker that stores values as YYYY-MM-DD for the API. */

export function DatePicker({

  value,

  onChange,

  disabled = false,

  placeholder = 'Pick a date',

  maxDate,

  minDate,

  id,

  popoverModal = false,

  birthDate = false,

  className,

}: DatePickerProps) {

  const [open, setOpen] = useState(false)

  const selected = useMemo(() => parseIsoDate(value), [value])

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



  const [month, setMonth] = useState<Date>(() => monthPageForValue(value, birthDate))



  useEffect(() => {

    if (!value) return

    const next = parseIsoDate(value)

    if (!next) return

    setMonth((prev) => (toIsoDate(prev) === value ? prev : next))

  }, [value])



  const handleOpenChange = (next: boolean) => {

    setOpen(next)

    if (next) {

      setMonth(monthPageForValue(value, birthDate))

    }

  }



  const disabledDays = useMemo(

    () => [...(max ? [{ after: max }] : []), ...(min ? [{ before: min }] : [])],

    [max, min],

  )



  const captionLayout = birthDate ? 'dropdown' : 'label'

  const popoverUsesModal = popoverModal && !birthDate



  return (

    <Popover open={open} onOpenChange={handleOpenChange} modal={popoverUsesModal}>

      <PopoverTrigger asChild>

        <Button

          id={id}

          type="button"

          variant="outline"

          disabled={disabled}

          className={cn(

            'h-10 w-full min-w-0 justify-start px-3 text-left font-normal',

            !selected && 'text-text-secondary',

            className,

          )}

        >

          <CalendarIcon className="mr-2 h-4 w-4 shrink-0 opacity-60" />

          {selected ? format(selected, 'dd MMM yyyy') : placeholder}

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

        <Calendar

          mode="single"

          month={month}

          onMonthChange={setMonth}

          selected={selected}

          captionLayout={captionLayout}

          startMonth={startMonth}

          endMonth={endMonth}

          disabled={disabledDays}

          onSelect={(date) => {

            onChange(date ? toIsoDate(date) : '')

            setOpen(false)

          }}

        />

      </PopoverContent>

    </Popover>

  )

}

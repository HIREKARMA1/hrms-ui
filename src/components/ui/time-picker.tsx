import { format, isValid, parse } from 'date-fns'
import { Clock } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'

export type TimePickerProps = {
  id?: string
  value: string
  onChange: (next: string) => void
  placeholder?: string
  disabled?: boolean
  popoverModal?: boolean
  className?: string
  /** Minute granularity in the dropdown (default 1). */
  minuteStep?: number
}

function parseTimeValue(value: string): { hour: string; minute: string } | undefined {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim())
  if (!match) return undefined
  const hour = match[1].padStart(2, '0')
  const minute = match[2].padStart(2, '0')
  const parsed = parse(`${hour}:${minute}`, 'HH:mm', new Date())
  if (!isValid(parsed)) return undefined
  return { hour, minute }
}

function formatTimeLabel(value: string): string {
  const parts = parseTimeValue(value)
  if (!parts) return ''
  return `${parts.hour}:${parts.minute}`
}

function buildMinuteOptions(step: number): string[] {
  const safeStep = Math.max(1, Math.min(30, Math.floor(step)))
  const out: string[] = []
  for (let minute = 0; minute < 60; minute += safeStep) {
    out.push(String(minute).padStart(2, '0'))
  }
  return out
}

const HOUR_OPTIONS = Array.from({ length: 24 }, (_, hour) => String(hour).padStart(2, '0'))

/** Shadcn-style time picker; values are stored as HH:mm (24-hour). */
export function TimePicker({
  id,
  value,
  onChange,
  placeholder = 'Pick time',
  disabled = false,
  popoverModal = false,
  className,
  minuteStep = 1,
}: TimePickerProps) {
  const [open, setOpen] = useState(false)
  const parsed = useMemo(() => parseTimeValue(value), [value])
  const [hour, setHour] = useState(parsed?.hour ?? '09')
  const [minute, setMinute] = useState(parsed?.minute ?? '00')

  const minuteOptions = useMemo(() => buildMinuteOptions(minuteStep), [minuteStep])

  useEffect(() => {
    if (!open) return
    const next = parseTimeValue(value)
    setHour(next?.hour ?? '09')
    setMinute(next?.minute ?? '00')
  }, [open, value])

  const label = formatTimeLabel(value)

  const emitChange = (nextHour: string, nextMinute: string) => {
    onChange(`${nextHour}:${nextMinute}`)
  }

  const handleOpenChange = (next: boolean) => {
    setOpen(next)
    if (!next && hour && minute) {
      emitChange(hour, minute)
    }
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange} modal={popoverModal}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          disabled={disabled}
          className={cn(
            'h-10 w-full min-w-0 justify-start px-3 text-left font-normal',
            !label && 'text-text-secondary',
            className,
          )}
        >
          <Clock className="mr-2 h-4 w-4 shrink-0 opacity-60" />
          <span className="truncate">{label || placeholder}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="z-[100] w-auto p-3" align="start" sideOffset={4}>
        <p className="mb-2 text-xs font-medium text-text-secondary">Time (24-hour)</p>
        <div className="flex items-center gap-2">
          <Select
            value={hour}
            onValueChange={(next) => {
              setHour(next)
              emitChange(next, minute)
            }}
          >
            <SelectTrigger className="w-[5.5rem]" aria-label="Hour">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="max-h-56">
              {HOUR_OPTIONS.map((option) => (
                <SelectItem key={option} value={option}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <span className="text-sm font-semibold text-navy">:</span>
          <Select
            value={minuteOptions.includes(minute) ? minute : minuteOptions[0]}
            onValueChange={(next) => {
              setMinute(next)
              emitChange(hour, next)
            }}
          >
            <SelectTrigger className="w-[5.5rem]" aria-label="Minute">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="max-h-56">
              {minuteOptions.map((option) => (
                <SelectItem key={option} value={option}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button
          type="button"
          size="sm"
          className="mt-3 h-8 w-full bg-brand-500 hover:bg-brand-600"
          onClick={() => setOpen(false)}
        >
          Done
        </Button>
      </PopoverContent>
    </Popover>
  )
}
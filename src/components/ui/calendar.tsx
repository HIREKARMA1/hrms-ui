import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import * as React from 'react'
import { DayPicker, type DropdownProps } from 'react-day-picker'

import { buttonVariants } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'

export type CalendarProps = React.ComponentProps<typeof DayPicker>

/** Radix select that forwards numeric values to react-day-picker’s caption handlers. */
function CalendarCaptionDropdown({
  value,
  onChange,
  options,
  disabled,
  'aria-label': ariaLabel,
  className,
}: DropdownProps) {
  const selected = options?.find((option) => option.value === value)
  const selectValue = value != null ? String(value) : undefined

  return (
    <Select
      value={selectValue}
      disabled={disabled}
      onValueChange={(next) => {
        onChange?.({
          target: { value: next },
        } as React.ChangeEvent<HTMLSelectElement>)
      }}
    >
      <SelectTrigger
        aria-label={ariaLabel}
        className={cn(
          'h-8 w-auto min-w-[5.25rem] gap-1 rounded-md border-border-soft px-2 text-xs font-medium shadow-none focus:ring-1',
          className,
        )}
        onPointerDown={(event) => event.stopPropagation()}
      >
        <SelectValue placeholder={ariaLabel}>{selected?.label}</SelectValue>
      </SelectTrigger>
      <SelectContent className="z-[300] max-h-60" position="popper">
        {(options ?? []).map((option) => (
          <SelectItem
            key={option.value}
            value={String(option.value)}
            disabled={option.disabled}
          >
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

const shadcnDayButton = cn(
  buttonVariants({ variant: 'ghost' }),
  'h-8 w-8 p-0 font-normal aria-selected:opacity-100',
)

const shadcnDayStates = {
  selected:
    'rounded-md bg-brand-500 text-white hover:bg-brand-600 hover:text-white focus:bg-brand-500 focus:text-white',
  today: 'rounded-md bg-muted-bg text-navy',
  outside: 'text-text-secondary opacity-50',
  disabled: 'text-text-secondary opacity-50',
  hidden: 'invisible',
}

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  captionLayout = 'label',
  ...props
}: CalendarProps) {
  const useDropdown = captionLayout === 'dropdown' || captionLayout === 'dropdown-months'

  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      captionLayout={captionLayout}
      {...(useDropdown ? { navLayout: 'around' as const } : {})}
      className={cn('p-3', className)}
      classNames={{
        months: 'flex flex-col gap-4 sm:flex-row',
        month: cn('space-y-4', useDropdown && 'relative space-y-3'),
        month_caption: cn(
          'flex items-center justify-center',
          useDropdown ? 'relative z-20 px-9' : 'relative h-7 pt-1',
        ),
        caption_label: 'select-none text-sm font-medium text-navy',
        dropdowns: cn(
          'relative z-20 flex items-center justify-center gap-1.5 text-sm font-medium',
        ),
        dropdown_root: 'relative',
        months_dropdown: 'relative',
        years_dropdown: 'relative',
        nav: cn(
          useDropdown
            ? 'pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center justify-between'
            : 'absolute inset-x-0 top-0 flex items-center justify-between',
        ),
        button_previous: cn(
          buttonVariants({ variant: 'outline' }),
          'pointer-events-auto z-10 h-7 w-7 bg-transparent p-0 opacity-70 hover:opacity-100',
        ),
        button_next: cn(
          buttonVariants({ variant: 'outline' }),
          'pointer-events-auto z-10 h-7 w-7 bg-transparent p-0 opacity-70 hover:opacity-100',
        ),
        month_grid: 'w-full border-collapse',
        weekdays: 'flex',
        weekday: 'w-8 text-center text-[0.8rem] font-normal text-text-secondary',
        week: 'mt-2 flex w-full',
        day: 'relative h-8 w-8 p-0 text-center text-sm',
        day_button: cn(
          shadcnDayButton,
          'rounded-md text-navy hover:bg-muted-bg hover:text-navy',
          'aria-selected:bg-brand-500 aria-selected:text-white aria-selected:hover:bg-brand-600 aria-selected:hover:text-white',
        ),
        ...shadcnDayStates,
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation, className: chevronClassName, ...chevronProps }) => {
          const Icon =
            orientation === 'left'
              ? ChevronLeft
              : orientation === 'right'
                ? ChevronRight
                : ChevronDown
          return <Icon className={cn('h-4 w-4', chevronClassName)} {...chevronProps} />
        },
        ...(useDropdown ? { Dropdown: CalendarCaptionDropdown } : {}),
      }}
      {...props}
    />
  )
}
Calendar.displayName = 'Calendar'

export { Calendar }
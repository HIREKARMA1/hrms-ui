import { CalendarClock } from 'lucide-react'

import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

import { todayInputValue } from '../../utils/leadCallback'

type CallbackDateFieldProps = {
  id: string
  value: string
  onChange: (value: string) => void
  disabled?: boolean
}

/** Required "Call back on" date shown when the Future Hiring status is chosen. */
export function CallbackDateField({ id, value, onChange, disabled }: CallbackDateFieldProps) {
  return (
    <div className="space-y-1.5 rounded-xl border border-[#C7D2FE] bg-[#EEF2FF] p-3">
      <Label htmlFor={id} className="flex items-center gap-1.5 text-[#3730A3]">
        <CalendarClock className="h-4 w-4" aria-hidden />
        Call back on <span className="text-hrms-danger">*</span>
      </Label>
      <Input
        id={id}
        type="date"
        required
        min={todayInputValue()}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 bg-white"
      />
      <p className="text-xs text-[#4338CA]">
        The lead shows up in your Callbacks due list on this date.
      </p>
    </div>
  )
}

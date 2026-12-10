import type { Dispatch, SetStateAction } from 'react'

import { DatePicker } from '@/components/ui/date-picker'
import { OFFICE_HOLIDAY_NOTIFY_INELIGIBLE_HINT } from '@/features/leave/utils/holidayNotifyEligibility'

import type { OfficeHolidayInput, OfficeHolidayType } from '../../types/officeCalendar'
import { OFFICE_HOLIDAY_TYPES } from '../../utils/officeHolidayForm'

const fieldClass = 'mt-1 h-10 w-full rounded-xl border border-hrms-border px-3 text-hrms-navy'
const datePickerClass =
  'mt-1 rounded-xl border-hrms-border text-hrms-navy font-normal shadow-none hover:bg-white'

type OfficeHolidayFormFieldsProps = {
  draft: OfficeHolidayInput
  setDraft: Dispatch<SetStateAction<OfficeHolidayInput>>
}

export function OfficeHolidayFormFields({ draft, setDraft }: OfficeHolidayFormFieldsProps) {
  return (
    <>
      <label className="text-sm text-hrms-text-secondary sm:col-span-2">
        Name
        <input
          className={fieldClass}
          value={draft.name}
          onChange={(event) => setDraft((state) => ({ ...state, name: event.target.value }))}
          required
        />
      </label>
      <label className="text-sm text-hrms-text-secondary">
        Start date
        <DatePicker
          id="office-holiday-start-date"
          value={draft.date}
          placeholder="Pick start date"
          popoverModal
          className={datePickerClass}
          onChange={(date) => {
            setDraft((state) => {
              const end = (state.endDate ?? '').slice(0, 10)
              const nextEnd = !end || end < date ? date : state.endDate
              return { ...state, date, endDate: nextEnd }
            })
          }}
        />
      </label>
      <label className="text-sm text-hrms-text-secondary">
        End date
        <DatePicker
          id="office-holiday-end-date"
          value={draft.endDate ?? draft.date}
          minDate={draft.date || undefined}
          placeholder="Pick end date"
          popoverModal
          className={datePickerClass}
          onChange={(endDate) => setDraft((state) => ({ ...state, endDate }))}
        />
      </label>
      <label className="text-sm text-hrms-text-secondary">
        Type
        <select
          className={fieldClass}
          value={draft.type}
          onChange={(event) =>
            setDraft((state) => ({ ...state, type: event.target.value as OfficeHolidayType }))
          }
        >
          {OFFICE_HOLIDAY_TYPES.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
        {draft.type === 'Optional' ? (
          <p className="mt-1 text-xs text-hrms-text-secondary">{OFFICE_HOLIDAY_NOTIFY_INELIGIBLE_HINT}</p>
        ) : null}
      </label>
      <label className="text-sm text-hrms-text-secondary sm:col-span-2">
        Description
        <textarea
          className="mt-1 min-h-[4rem] w-full rounded-xl border border-hrms-border px-3 py-2 text-hrms-navy"
          value={draft.description}
          onChange={(event) => setDraft((state) => ({ ...state, description: event.target.value }))}
        />
      </label>
    </>
  )
}
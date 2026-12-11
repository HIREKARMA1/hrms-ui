import type { Dispatch, SetStateAction } from 'react'

import { DatePicker } from '@/components/ui/date-picker'
import { Input } from '@/components/ui/input'
import { TimePicker } from '@/components/ui/time-picker'
import { Label } from '@/components/ui/label'

import type { OfficeCalendarEventInput, OfficeEventFormType } from '../../types/officeCalendar'
import { OFFICE_EVENT_FORM_TYPES, OFFICE_EVENT_SELECT_CLASS } from './officeEventFormConstants'

const pickerTriggerClass =
  'mt-1 h-10 rounded-xl border-hrms-border text-hrms-navy font-normal shadow-none hover:bg-white'

type FieldsProps = {
  draft: OfficeCalendarEventInput
  setDraft: Dispatch<SetStateAction<OfficeCalendarEventInput>>
}

export function OfficeEventFormPrimaryFields({ draft, setDraft }: FieldsProps) {
  return (
    <>
      <div className="sm:col-span-2">
        <Label htmlFor="office-event-title">Title</Label>
        <Input
          id="office-event-title"
          className="mt-1"
          value={draft.title}
          onChange={(e) => setDraft((state) => ({ ...state, title: e.target.value }))}
          required
        />
      </div>
      <div>
        <Label htmlFor="office-event-type">Type</Label>
        <select
          id="office-event-type"
          className={OFFICE_EVENT_SELECT_CLASS}
          value={draft.type === 'holiday' ? 'event' : draft.type}
          onChange={(e) =>
            setDraft((state) => ({
              ...state,
              type: e.target.value as OfficeEventFormType,
            }))
          }
        >
          {OFFICE_EVENT_FORM_TYPES.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
      </div>
      <div>
        <Label htmlFor="office-event-visibility">Visibility</Label>
        <select
          id="office-event-visibility"
          className={OFFICE_EVENT_SELECT_CLASS}
          value={draft.visibility}
          onChange={(e) =>
            setDraft((state) => ({
              ...state,
              visibility: e.target.value as OfficeCalendarEventInput['visibility'],
            }))
          }
        >
          <option value="public">Public</option>
          <option value="private">Private</option>
        </select>
      </div>
      <div>
        <Label htmlFor="office-event-start">Start date</Label>
        <DatePicker
          id="office-event-start"
          value={draft.startDate}
          placeholder="Pick start date"
          maxDate={draft.endDate || undefined}
          popoverModal
          className={pickerTriggerClass}
          onChange={(startDate) =>
            setDraft((state) => ({
              ...state,
              startDate,
              endDate: state.endDate < startDate ? startDate : state.endDate,
            }))
          }
        />
      </div>
      <div>
        <Label htmlFor="office-event-end">End date</Label>
        <DatePicker
          id="office-event-end"
          value={draft.endDate}
          placeholder="Pick end date"
          minDate={draft.startDate || undefined}
          popoverModal
          className={pickerTriggerClass}
          onChange={(endDate) => setDraft((state) => ({ ...state, endDate }))}
        />
      </div>
      <label className="flex items-center gap-2 text-sm text-hrms-navy sm:col-span-2">
        <input
          type="checkbox"
          checked={draft.allDay}
          onChange={(e) => setDraft((state) => ({ ...state, allDay: e.target.checked }))}
        />
        All day
      </label>
      {!draft.allDay ? (
        <>
          <div>
            <Label htmlFor="office-event-start-time">Start time</Label>
            <TimePicker
              id="office-event-start-time"
              value={draft.startTime ?? ''}
              placeholder="Pick start time"
              popoverModal
              className={pickerTriggerClass}
              onChange={(startTime) => setDraft((state) => ({ ...state, startTime }))}
            />
          </div>
          <div>
            <Label htmlFor="office-event-end-time">End time</Label>
            <TimePicker
              id="office-event-end-time"
              value={draft.endTime ?? ''}
              placeholder="Pick end time"
              popoverModal
              className={pickerTriggerClass}
              onChange={(endTime) => setDraft((state) => ({ ...state, endTime }))}
            />
          </div>
        </>
      ) : null}
    </>
  )
}
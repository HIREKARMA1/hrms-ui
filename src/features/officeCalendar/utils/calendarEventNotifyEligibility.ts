import type { OfficeCalendarEvent } from '../types/officeCalendar'

export const OFFICE_EVENT_NOTIFY_INELIGIBLE_HINT =
  'Only company-wide (public) calendar events can be notified to all employees.'

export function isOfficeCalendarEventNotifiable(event: OfficeCalendarEvent): boolean {
  return event.type !== 'holiday' && event.visibility === 'public'
}
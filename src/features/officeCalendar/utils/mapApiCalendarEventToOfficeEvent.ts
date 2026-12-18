import type { OfficeCalendarEvent } from '../types/officeCalendar'
import type { ApiCalendarEventItem } from '../types/api/calendarEventsList.types'

import {
  isoToCalendarDateKey,
  isoToCalendarTimeHm,
} from './calendarEventLocalDateTime'
import {
  mapApiCalendarEventTypeToOffice,
  mapApiCalendarVisibilityToOffice,
} from './calendarEventTypeApiMap'
import {
  coerceApiStringWithFallback,
  coerceOptionalApiString,
  resolveCalendarEventOrganizerName,
} from './calendarEventApiText'

function resolveDateField(item: ApiCalendarEventItem, kind: 'start' | 'end'): string {
  if (kind === 'start') {
    const raw = item.startDate ?? item.startAt ?? item.startsAt ?? item.startTime
    const plain = coerceOptionalApiString(raw)
    if (plain && /^\d{4}-\d{2}-\d{2}$/.test(plain)) return plain
    return isoToCalendarDateKey(raw)
  }
  const raw = item.endDate ?? item.endAt ?? item.endsAt ?? item.endTime
  const plain = coerceOptionalApiString(raw)
  if (plain && /^\d{4}-\d{2}-\d{2}$/.test(plain)) return plain
  return isoToCalendarDateKey(raw)
}

function resolveTimeField(item: ApiCalendarEventItem, kind: 'start' | 'end'): string | undefined {
  const inline = kind === 'start' ? item.startTime : item.endTime
  const inlineText = coerceOptionalApiString(inline)
  if (inlineText && /^\d{2}:\d{2}/.test(inlineText)) {
    return inlineText.slice(0, 5)
  }
  const iso = kind === 'start' ? item.startAt ?? item.startsAt : item.endAt ?? item.endsAt
  return isoToCalendarTimeHm(iso)
}

/** Maps GET /calendar/events list item → office calendar event. */
export function mapApiCalendarEventToOfficeEvent(item: ApiCalendarEventItem): OfficeCalendarEvent {
  const startDate = resolveDateField(item, 'start')
  const endDate = resolveDateField(item, 'end') || startDate
  const allDay = item.isAllDay ?? item.allDay ?? false

  return {
    id: item.id,
    title: coerceApiStringWithFallback(item.title ?? item.name, 'Event'),
    type: mapApiCalendarEventTypeToOffice(item.type ?? item.eventType ?? item.category),
    startDate,
    endDate,
    startTime: allDay ? undefined : resolveTimeField(item, 'start'),
    endTime: allDay ? undefined : resolveTimeField(item, 'end'),
    allDay,
    visibility: mapApiCalendarVisibilityToOffice(item.visibility, item.isPublic),
    departmentId: item.departmentId ?? null,
    branchId: item.branchId ?? null,
    organizerName: resolveCalendarEventOrganizerName(item),
    description: coerceOptionalApiString(item.description) ?? '',
  }
}

export function mapApiCalendarEventsListToOfficeEvents(
  items: ApiCalendarEventItem[],
): OfficeCalendarEvent[] {
  return items
    .map(mapApiCalendarEventToOfficeEvent)
    .filter((item) => item.id && item.title && item.startDate)
}
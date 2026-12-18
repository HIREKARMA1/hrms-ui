import { useMemo, useState } from 'react'

import { useGetCalendarEventByIdQuery } from '../api/calendarApi'
import type { OfficeCalendarEvent } from '../types/officeCalendar'
import { toDateKey } from '../utils/formatOfficeCalendarDate'

export type EventFormState = {
  open: boolean
  mode: 'create' | 'edit'
  event: OfficeCalendarEvent | null
  defaultStartDate?: string
}

type UseOfficeCalendarEventDialogsOptions = {
  /** When true, load detail by id if the event is not in the year list yet. */
  resolveDetailFromApi?: boolean
}

export function useOfficeCalendarEventDialogs(
  visibleEvents: OfficeCalendarEvent[],
  options?: UseOfficeCalendarEventDialogsOptions,
) {
  const [eventForm, setEventForm] = useState<EventFormState>({
    open: false,
    mode: 'create',
    event: null,
  })
  const [detailEventId, setDetailEventId] = useState<string | null>(null)

  const detailFromList = useMemo(() => {
    if (!detailEventId) return null
    return visibleEvents.find((item) => item.id === detailEventId) ?? null
  }, [detailEventId, visibleEvents])

  const { data: detailFromApi, isFetching: detailFetching } = useGetCalendarEventByIdQuery(
    detailEventId ?? '',
    {
      skip: !detailEventId || !options?.resolveDetailFromApi || Boolean(detailFromList),
    },
  )

  const detailEvent = detailFromList ?? detailFromApi ?? null

  function openCreateEvent(defaultStartDate?: string) {
    setEventForm({
      open: true,
      mode: 'create',
      event: null,
      defaultStartDate: defaultStartDate ?? toDateKey(new Date()),
    })
  }

  function openEditEvent(event: OfficeCalendarEvent) {
    setEventForm({
      open: true,
      mode: 'edit',
      event,
    })
    setDetailEventId(null)
  }

  return {
    eventForm,
    setEventForm,
    detailEvent,
    detailFetching,
    detailEventId,
    setDetailEventId,
    openCreateEvent,
    openEditEvent,
  }
}
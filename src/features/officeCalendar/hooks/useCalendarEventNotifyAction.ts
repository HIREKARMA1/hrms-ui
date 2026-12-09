/**
 * POST /calendar/events/{id}/notify for a calendar event.
 */

import { useCallback, useRef, useState } from 'react'

import { useNotifyCalendarEventMutation } from '@/features/officeCalendar/api/calendarEventsApi'
import { getApiErrorMessage } from '@/services/api/errors'

import type { OfficeCalendarEvent } from '../types/officeCalendar'

import { formatOfficeDate } from '../utils/formatOfficeCalendarDate'
import {
  isOfficeCalendarEventNotifiable,
  OFFICE_EVENT_NOTIFY_INELIGIBLE_HINT,
} from '../utils/calendarEventNotifyEligibility'
import { useCanNotifyCalendarEvent } from './useCanNotifyCalendarEvent'
import { useOfficeCalendarConfirm } from './useOfficeCalendarConfirm'
import { useOfficeCalendarToast } from './useOfficeCalendarToast'

function isAlreadyNotifiedError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null || !('status' in error)) return false
  return error.status === 409
}

function formatEventWhen(event: OfficeCalendarEvent): string {
  const start = formatOfficeDate(event.startDate)
  if (event.endDate !== event.startDate) {
    return `${start} → ${formatOfficeDate(event.endDate)}`
  }
  if (event.allDay) return `${start} (all day)`
  if (event.startTime) {
    return `${start} · ${event.startTime}${event.endTime ? `–${event.endTime}` : ''}`
  }
  return start
}

export function useCalendarEventNotifyAction() {
  const canNotify = useCanNotifyCalendarEvent()
  const { showToast } = useOfficeCalendarToast()
  const { requestConfirm } = useOfficeCalendarConfirm()
  const [notify] = useNotifyCalendarEventMutation()
  const [notifyingEventId, setNotifyingEventId] = useState<string | null>(null)
  const notifyBusyRef = useRef(false)

  const isNotifyLoading = useCallback(
    (id: string) => notifyingEventId === id,
    [notifyingEventId],
  )

  const handleNotify = useCallback(
    async (event: OfficeCalendarEvent) => {
      if (!canNotify) {
        showToast('You need calendar:notify to send event notifications.')
        return
      }
      if (!isOfficeCalendarEventNotifiable(event)) {
        showToast(OFFICE_EVENT_NOTIFY_INELIGIBLE_HINT)
        return
      }
      if (notifyBusyRef.current || notifyingEventId !== null) return
      notifyBusyRef.current = true

      const whenLabel = formatEventWhen(event)

      try {
        const confirmed = await requestConfirm({
          title: 'Notify employees?',
          description: `Send an email to all active employees about “${event.title}” (${whenLabel})?`,
          confirmLabel: 'Send notification',
          variant: 'default',
          footnote: null,
        })
        if (!confirmed) return

        const send = async (resend: boolean) => {
          const result = await notify({ id: event.id, resend: resend || undefined }).unwrap()
          if (result.status === 'PARTIAL') {
            showToast(`Notification partially sent for “${event.title}”.`)
          } else if (result.status === 'FAILED') {
            showToast(`Notification failed for “${event.title}”.`)
          } else {
            showToast(`Employees notified about “${event.title}”.`)
          }
        }

        setNotifyingEventId(event.id)
        try {
          try {
            await send(false)
          } catch (error) {
            if (isAlreadyNotifiedError(error)) {
              const ok = await requestConfirm({
                title: 'Send again?',
                description: `Employees were already notified about “${event.title}”. Send again?`,
                confirmLabel: 'Send again',
                variant: 'default',
                footnote: null,
              })
              if (!ok) return
              try {
                await send(true)
              } catch (retryError) {
                showToast(
                  getApiErrorMessage(retryError, 'Could not resend calendar event notification.'),
                )
              }
              return
            }
            showToast(getApiErrorMessage(error, 'Could not send calendar event notification.'))
          }
        } finally {
          setNotifyingEventId(null)
        }
      } finally {
        notifyBusyRef.current = false
      }
    },
    [canNotify, notify, notifyingEventId, requestConfirm, showToast],
  )

  return { canNotify, isNotifyLoading, handleNotify }
}
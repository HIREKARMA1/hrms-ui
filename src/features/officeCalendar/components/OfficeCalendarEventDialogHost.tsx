import { OfficeEventDetailDialog } from './OfficeEventDetailDialog'
import { OfficeEventFormDialog } from './OfficeEventFormDialog'
import type { EventFormState } from '../hooks/useOfficeCalendarEventDialogs'
import type { OfficeCalendarEvent } from '../types/officeCalendar'

type OfficeCalendarEventDialogHostProps = {
  eventForm: EventFormState
  setEventFormOpen: (open: boolean) => void
  detailEvent: OfficeCalendarEvent | null
  detailOpen: boolean
  detailLoading?: boolean
  onDetailOpenChange: (open: boolean) => void
  canEditEvents: boolean
  canDeleteEvents: boolean
  canNotifyEvents?: boolean
  onNotifyEvent?: (event: OfficeCalendarEvent) => void
  isEventNotifyLoading?: (id: string) => boolean
  onEditDetail: () => void
  onDetailDeleted: () => void
}

export function OfficeCalendarEventDialogHost({
  eventForm,
  setEventFormOpen,
  detailEvent,
  detailOpen,
  detailLoading = false,
  onDetailOpenChange,
  canEditEvents,
  canDeleteEvents,
  canNotifyEvents = false,
  onNotifyEvent,
  isEventNotifyLoading,
  onEditDetail,
  onDetailDeleted,
}: OfficeCalendarEventDialogHostProps) {
  return (
    <>
      <OfficeEventFormDialog
        open={eventForm.open}
        onOpenChange={setEventFormOpen}
        mode={eventForm.mode}
        initial={eventForm.event}
        defaultStartDate={eventForm.defaultStartDate}
      />
      <OfficeEventDetailDialog
        event={detailEvent}
        loading={detailLoading}
        open={detailOpen}
        onOpenChange={onDetailOpenChange}
        canEdit={canEditEvents}
        canDelete={canDeleteEvents}
        canNotify={canNotifyEvents}
        notifyLoading={
          detailEvent && isEventNotifyLoading ? isEventNotifyLoading(detailEvent.id) : false
        }
        onNotify={
          detailEvent && onNotifyEvent ? () => onNotifyEvent(detailEvent) : undefined
        }
        onEdit={onEditDetail}
        onDeleted={onDetailDeleted}
      />
    </>
  )
}
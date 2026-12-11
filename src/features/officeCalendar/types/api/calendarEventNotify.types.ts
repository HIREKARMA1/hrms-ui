/** POST /calendar/events/{id}/notify */

export type CalendarEventNotifyRequest = {
  id: string
  resend?: boolean
}

export type CalendarEventNotifyResult = {
  status: string
  recipientCount?: number
  sent?: number
  failed?: number
  notifiedAt?: string
}
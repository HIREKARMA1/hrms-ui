/**
 * Normalizes POST /calendar/events/{id}/notify response data.
 */
import type { CalendarEventNotifyResult } from '../types/api/calendarEventNotify.types'

export function normalizeCalendarEventNotifyResult(raw: unknown): CalendarEventNotifyResult {
  const body =
    raw && typeof raw === 'object' && 'data' in raw
      ? (raw as { data: unknown }).data
      : raw
  const root = body && typeof body === 'object' ? (body as Record<string, unknown>) : {}
  return {
    status: String(root.status ?? 'SENT'),
    recipientCount: Number(root.recipientCount ?? root.recipients) || undefined,
    sent: Number(root.sentCount ?? root.sent) || undefined,
    failed: Number(root.failedCount ?? root.failed) || undefined,
    notifiedAt: typeof root.notifiedAt === 'string' ? root.notifiedAt : undefined,
  }
}
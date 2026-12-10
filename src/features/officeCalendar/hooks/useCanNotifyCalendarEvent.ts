/**
 * True when the user may POST /calendar/events/{id}/notify.
 */
import { useAppSelector } from '@/app/store/hooks'
import { selectAccessToken, selectCurrentUser } from '@/features/auth/store/authSlice'

import {
  CALENDAR_NOTIFY_PERMISSION,
  CALENDAR_READ_FOR_NOTIFY_PERMISSION,
} from '../constants/calendarEventsApiAccess'

export function useCanNotifyCalendarEvent(): boolean {
  const token = useAppSelector(selectAccessToken)
  const user = useAppSelector(selectCurrentUser)
  const permissions = user?.permissions ?? []
  return Boolean(
    token &&
      permissions.includes(CALENDAR_READ_FOR_NOTIFY_PERMISSION) &&
      permissions.includes(CALENDAR_NOTIFY_PERMISSION),
  )
}
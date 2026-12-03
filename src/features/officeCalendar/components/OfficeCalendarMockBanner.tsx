import { X } from 'lucide-react'

import { useAppSelector } from '@/app/store/hooks'
import { selectAccessToken } from '@/features/auth/store/authSlice'

import type {
  OfficeCalendarEventListSource,
  OfficeHolidayListSource,
} from '../context/officeCalendarContext'
import { useDismissibleMockBanner } from '../hooks/useDismissibleMockBanner'
import { CALENDAR_INFO_BANNER, CALENDAR_MOTION } from './shared/officeCalendarUi'

type OfficeCalendarMockBannerProps = {
  eventsSource?: OfficeCalendarEventListSource
  holidaysSource?: OfficeHolidayListSource
}

export function OfficeCalendarMockBanner({
  eventsSource = 'demo',
  holidaysSource = 'demo',
}: OfficeCalendarMockBannerProps) {
  const signedIn = Boolean(useAppSelector(selectAccessToken))
  const { dismissed, dismiss } = useDismissibleMockBanner()
  if (dismissed) return null
  if (eventsSource === 'api' && holidaysSource === 'api') return null

  const message = signedIn
    ? eventsSource !== 'api' && holidaysSource !== 'api'
      ? 'Calendar events and holidays are empty until your account has calendar and holiday read permissions. Ask an administrator to grant access if lists stay blank.'
      : eventsSource !== 'api'
        ? 'Events are not loading from the server. Ensure your role includes calendar read permission.'
        : 'Holidays are not loading from the server. Ensure your role includes holiday read permission.'
    : eventsSource === 'demo' && holidaysSource === 'demo'
      ? 'Unsigned demo: events and holidays use a local preview store.'
      : eventsSource === 'demo'
        ? 'Unsigned demo: events use a local preview until calendar API access is configured.'
        : 'Unsigned demo: some holiday data uses a local preview until holiday API access is configured.'

  return (
    <div className={`${CALENDAR_INFO_BANNER} flex items-start justify-between gap-3`}>
      <p className="text-sm text-hrms-navy">
        {message}
        {signedIn ? null : ' Office holidays on this module are separate from Attendance until sync is defined.'}
      </p>
      <button
        type="button"
        onClick={dismiss}
        className={`shrink-0 rounded-md p-1 text-hrms-text-muted hover:text-hrms-navy ${CALENDAR_MOTION}`}
        aria-label="Dismiss notice"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  )
}
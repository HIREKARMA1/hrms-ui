import type { UserRole } from '@/features/leave/constants/userRoles'
import { isHrAdminExperience } from '@/features/leave/constants/userRoles'

import type {
  OfficeCalendarEventListSource,
  OfficeHolidayListSource,
} from '../context/officeCalendarContext'
import type { OfficeCalendarPageTabId } from '../hooks/useOfficeCalendarPageTabs'
import { useOfficeCalendarOverviewData } from '../hooks/useOfficeCalendarOverviewData'
import { useOfficeCalendarOverviewInsights } from '../hooks/useOfficeCalendarOverviewInsights'
import type { OfficeCalendarEvent, OfficeHoliday } from '../types/officeCalendar'
import { OfficeCalendarMockBanner } from './OfficeCalendarMockBanner'
import { OfficeCalendarOverviewSummaryCard } from './overview/OfficeCalendarOverviewSummaryCard'
import { OfficeCalendarOverviewTodayCard } from './overview/OfficeCalendarOverviewTodayCard'
import { OfficeCalendarOverviewUpcomingEventsCard } from './overview/OfficeCalendarOverviewUpcomingEventsCard'

type OfficeCalendarOverviewTabProps = {
  role: UserRole
  holidays: OfficeHoliday[]
  events: OfficeCalendarEvent[]
  onNavigate: (tab: OfficeCalendarPageTabId) => void
  canCreateEvents?: boolean
  onScheduleEvent?: () => void
  onOpenEvent?: (eventId: string) => void
  eventsSource?: OfficeCalendarEventListSource
  holidaysSource?: OfficeHolidayListSource
}

/** Office Calendar Overview tab content (/manager/calendar and role variants). */
export function OfficeCalendarOverviewTab({
  role,
  holidays,
  events,
  onNavigate,
  canCreateEvents,
  onScheduleEvent,
  onOpenEvent,
  eventsSource = 'demo',
  holidaysSource = 'demo',
}: OfficeCalendarOverviewTabProps) {
  const insights = useOfficeCalendarOverviewInsights(eventsSource)
  const data = useOfficeCalendarOverviewData(holidays, events, {
    todayEvents: insights.todayEvents,
    upcomingEvents: insights.upcomingEvents,
  })

  return (
    <div className="flex flex-col gap-5 font-[family-name:var(--font-inter)]">
      {isHrAdminExperience(role) ? (
        <OfficeCalendarMockBanner eventsSource={eventsSource} holidaysSource={holidaysSource} />
      ) : null}

      <OfficeCalendarOverviewSummaryCard
        role={role}
        events={events}
        onNavigate={onNavigate}
        canCreateEvents={canCreateEvents}
        onScheduleEvent={onScheduleEvent}
      />

      <OfficeCalendarOverviewTodayCard
        todayKey={data.todayKey}
        todayHolidays={[]}
        todayEvents={data.todayEvents}
        onOpenEvent={onOpenEvent}
      />

      <OfficeCalendarOverviewUpcomingEventsCard
        subtitle={`${data.thisWeekCount} in the next 7 days`}
        todayKey={data.todayKey}
        items={data.upcomingEvents}
        emptyLabel="No upcoming events."
        onViewAll={() => onNavigate('Calendar')}
        onOpenEvent={onOpenEvent}
      />
    </div>
  )
}

/**
 * Action buttons for Office Calendar Overview summary card (no title band).
 */

import { CalendarDays, Plus } from 'lucide-react'

import { Button } from '@/components/ui/button'

import type { UserRole } from '@/features/leave/constants/userRoles'

import type { OfficeCalendarPageTabId } from '../../hooks/useOfficeCalendarPageTabs'
import { OVERVIEW_MOTION, OVERVIEW_SUMMARY_HEADER } from './officeCalendarOverviewUi'

type OfficeCalendarOverviewSummaryHeaderProps = {
  role: UserRole
  onNavigate: (tab: OfficeCalendarPageTabId) => void
  canCreateEvents?: boolean
  onScheduleEvent?: () => void
}

export function OfficeCalendarOverviewSummaryHeader({
  onNavigate,
  canCreateEvents,
  onScheduleEvent,
}: OfficeCalendarOverviewSummaryHeaderProps) {
  return (
    <div className={`${OVERVIEW_SUMMARY_HEADER} flex flex-wrap items-center justify-end gap-2`}>
      <Button
        type="button"
        size="sm"
        className={`gap-1.5 bg-hrms-primary text-white hover:bg-hrms-primary-hover ${OVERVIEW_MOTION}`}
        onClick={() => onNavigate('Calendar')}
      >
        <CalendarDays className="h-4 w-4" aria-hidden />
        Open calendar
      </Button>
      {canCreateEvents && onScheduleEvent ? (
        <Button
          type="button"
          size="sm"
          variant="outline"
          className={`gap-1.5 border-hrms-border bg-white text-hrms-navy ${OVERVIEW_MOTION}`}
          onClick={onScheduleEvent}
        >
          <Plus className="h-4 w-4" aria-hidden />
          Schedule event
        </Button>
      ) : null}
    </div>
  )
}

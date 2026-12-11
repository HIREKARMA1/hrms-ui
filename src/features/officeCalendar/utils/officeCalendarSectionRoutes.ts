import type { UserRole } from '@/features/leave/constants/userRoles'
import type { RoleNavChild } from '@/features/rbac/types/roles'

import {
  calendarTabsForRole,
  defaultCalendarTabForRole,
  type OfficeCalendarPageTabId,
} from '../hooks/useOfficeCalendarPageTabs'
import { calendarBaseFromPathname } from './calendarModuleBasePath'
import { isOfficeCalendarHolidayTab } from './officeCalendarTabFeatures'

export function calendarPathForTab(tab: OfficeCalendarPageTabId, base = '/hradmin/calendar'): string {
  if (tab === 'Overview') return base
  if (tab === 'Holidays') return `${base}/holidays`
  return `${base}/schedule`
}

export function calendarTabFromSection(
  section: string | undefined,
  pathname: string,
  role: UserRole,
): OfficeCalendarPageTabId {
  const allowed = calendarTabsForRole(role) as readonly OfficeCalendarPageTabId[]
  const defaultTab = defaultCalendarTabForRole(role)
  const base = calendarBaseFromPathname(pathname)

  if (pathname === base || pathname === `${base}/`) {
    return defaultTab
  }

  if (
    (section === 'holidays' || pathname.endsWith('/holidays')) &&
    allowed.includes('Holidays')
  ) {
    return 'Holidays'
  }

  if (section === 'schedule' && allowed.includes('Calendar')) {
    return 'Calendar'
  }

  return defaultTab
}

export function calendarNavChildrenForRole(role: UserRole, base = '/hradmin/calendar'): RoleNavChild[] {
  return calendarTabsForRole(role).map((tab) => {
    const child: RoleNavChild = {
      title: tab,
      path: calendarPathForTab(tab, base),
    }
    if (isOfficeCalendarHolidayTab(tab)) {
      child.feature = 'calendar.holidays'
    }
    return child
  })
}
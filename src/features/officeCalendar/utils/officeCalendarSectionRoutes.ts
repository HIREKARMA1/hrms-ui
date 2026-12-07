import type { UserRole } from '@/features/leave/constants/userRoles'

import {
  calendarTabsForRole,
  defaultCalendarTabForRole,
  type OfficeCalendarPageTabId,
} from '../hooks/useOfficeCalendarPageTabs'
import { calendarBaseFromPathname } from './calendarModuleBasePath'

export function calendarPathForTab(tab: OfficeCalendarPageTabId, base = '/hradmin/calendar'): string {
  if (tab === 'Overview') return base
  return `${base}/schedule`
}

export function calendarTabFromSection(
  section: string | undefined,
  pathname: string,
  role: UserRole,
): OfficeCalendarPageTabId {
  const allowed = calendarTabsForRole(role)
  const defaultTab = defaultCalendarTabForRole(role)
  const base = calendarBaseFromPathname(pathname)

  if (pathname === base || pathname === `${base}/`) {
    return defaultTab
  }

  // Legacy /holidays URLs redirect to the default calendar tab (holidays UI removed).
  if (pathname.endsWith('/holidays')) {
    return defaultTab
  }

  if (section === 'schedule' && allowed.includes('Calendar')) {
    return 'Calendar'
  }

  return defaultTab
}

export function calendarNavChildrenForRole(role: UserRole, base = '/hradmin/calendar') {
  return calendarTabsForRole(role).map((tab) => ({
    title: tab,
    path: calendarPathForTab(tab, base),
  }))
}
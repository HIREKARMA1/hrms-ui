import type { UserRole } from '@/features/leave/constants/userRoles'
import { isEmployeeExperience } from '@/features/leave/constants/userRoles'

import { LEADS_PAGE_SIZE } from '../api/leadsApi'
import type { LeadsListQuery } from '../context/leadsContext'
import type { LeadsPageTabId } from '../hooks/useLeadsPageTabs'

/** Page size of the unassigned pool, so "Select 50" can pick a full batch. */
export const LEADS_POOL_PAGE_SIZE = 50

export const LEADS_QUICK_SELECT_COUNTS = [10, 30, 50] as const

/** Tabs whose list honours the header From / To created-date range. */
export const LEADS_DATE_RANGE_TABS: readonly LeadsPageTabId[] = [
  'All Leads',
  'Team Leads',
  'My Leads',
  'Pipeline',
]

/** Drill-down filters from the Lead activity report (not the header date range). */
export const CLEARED_REPORT_FILTERS = {
  createdByEmployeeId: undefined,
  calledOn: undefined,
  calledByEmployeeId: undefined,
  needsAction: undefined,
} satisfies Partial<LeadsListQuery>

export const CLEARED_DATE_RANGE = {
  createdFrom: undefined,
  createdTo: undefined,
} satisfies Partial<LeadsListQuery>

export const CLEARED_DRILL_FILTERS = {
  ...CLEARED_REPORT_FILTERS,
  ...CLEARED_DATE_RANGE,
} satisfies Partial<LeadsListQuery>

/**
 * List query each tab starts from. Org lists keep report drill-down filters; personal views
 * drop them. The header date range carries across list tabs. Returns null for tabs that do not
 * use the shared list.
 */
export function listQueryForTab(
  tab: LeadsPageTabId,
  role: UserRole,
): Partial<LeadsListQuery> | null {
  switch (tab) {
    case 'My Leads':
      return {
        view: 'mine',
        sortOrder: undefined,
        assignedEmployeeId: undefined,
        limit: LEADS_PAGE_SIZE,
        ...CLEARED_REPORT_FILTERS,
      }
    case 'Unassigned pool':
      return {
        view: 'pool',
        sortOrder: 'asc',
        assignment: undefined,
        assignedEmployeeId: undefined,
        limit: LEADS_POOL_PAGE_SIZE,
        ...CLEARED_DRILL_FILTERS,
      }
    case 'All Leads':
    case 'Team Leads':
      return { view: undefined, sortOrder: undefined, limit: LEADS_PAGE_SIZE }
    case 'Pipeline':
      return {
        view: isEmployeeExperience(role) ? 'mine' : undefined,
        sortOrder: undefined,
        assignment: undefined,
        assignedEmployeeId: undefined,
        limit: LEADS_PAGE_SIZE,
        ...CLEARED_REPORT_FILTERS,
      }
    case 'Overview':
      return {
        view: isEmployeeExperience(role) ? 'mine' : undefined,
        sortOrder: undefined,
        assignment: undefined,
        assignedEmployeeId: undefined,
        limit: LEADS_PAGE_SIZE,
        ...CLEARED_DRILL_FILTERS,
      }
    default:
      return null
  }
}

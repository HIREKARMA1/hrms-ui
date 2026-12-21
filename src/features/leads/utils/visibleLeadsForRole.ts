import type { UserRole } from '@/features/leave/constants/userRoles'
import {
  isEmployeeExperience,
  isManagerExperience,
} from '@/features/leave/constants/userRoles'

import type { Lead } from '../types/lead'
import { filterLeadsByScope } from './filterLeadsByScope'

/** Employees see their own leads plus the unassigned pool (the server enforces the same). */
export function visibleLeadsForRole(
  leads: Lead[],
  role: UserRole,
  actorEmployeeId: string,
): Lead[] {
  if (isEmployeeExperience(role)) {
    const mine = new Set(filterLeadsByScope(leads, 'my', actorEmployeeId).map((lead) => lead.id))
    return leads.filter((lead) => mine.has(lead.id) || !lead.assignedEmployeeId)
  }
  if (isManagerExperience(role)) {
    return filterLeadsByScope(leads, 'team', actorEmployeeId)
  }
  return leads
}

import type { LeadsListScope } from '../constants/leadsDemoActor'
import type { Lead } from '../types/lead'

/**
 * Client-side guard on top of the server `view` filter: "my" is assigned to or created by the
 * actor, "pool" is unassigned. Team currently shows all readable leads (no team-roster API yet).
 */
export function filterLeadsByScope(
  leads: Lead[],
  scope: LeadsListScope,
  actorEmployeeId: string,
): Lead[] {
  if (scope === 'org' || scope === 'team') return leads
  if (scope === 'pool') return leads.filter((item) => !item.assignedEmployeeId)
  if (!actorEmployeeId) return []
  return leads.filter(
    (item) =>
      item.assignedEmployeeId === actorEmployeeId || item.createdByEmployeeId === actorEmployeeId,
  )
}

/** Mirrors the server rule: own leads, or unassigned leads the actor created. */
export function canChangeLeadStatus(
  lead: Lead,
  actorEmployeeId: string,
  isAssigner: boolean,
): boolean {
  if (isAssigner) return true
  if (!actorEmployeeId) return false
  if (lead.assignedEmployeeId === actorEmployeeId) return true
  return !lead.assignedEmployeeId && lead.createdByEmployeeId === actorEmployeeId
}

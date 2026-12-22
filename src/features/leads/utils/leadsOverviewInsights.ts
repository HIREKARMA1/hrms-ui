/**
 * Derived metrics for Leads Overview from a list of leads (fallback while server totals load).
 */

import type { Lead, LeadActivity } from '../types/lead'
import { collectLeadDuplicatePairs } from './leadDuplicatePairs'

const WEEK_MS = 7 * 24 * 60 * 60 * 1000

export type CallStatusFunnelRow = {
  status: string
  count: number
}

export function buildLeadCallStatusFunnel(
  leads: Lead[],
  statusNames: string[] = [],
): CallStatusFunnelRow[] {
  const counts = new Map<string, number>()
  leads.forEach((lead) => {
    const key = lead.callStatusName?.trim() || 'Unset'
    counts.set(key, (counts.get(key) ?? 0) + 1)
  })

  const ordered = statusNames.length
    ? statusNames.map((name) => ({ status: name, count: counts.get(name) ?? 0 }))
    : Array.from(counts.entries())
        .filter(([status]) => status !== 'Unset')
        .map(([status, count]) => ({ status, count }))
        .sort((a, b) => b.count - a.count || a.status.localeCompare(b.status))

  const unset = counts.get('Unset') ?? 0
  if (unset > 0 || !statusNames.length) {
    const withoutUnset = ordered.filter((row) => row.status !== 'Unset')
    return unset > 0 ? [...withoutUnset, { status: 'Unset', count: unset }] : withoutUnset
  }
  return ordered
}

export function countLeadsByCallStatus(leads: Lead[]): Record<string, number> {
  return leads.reduce<Record<string, number>>((acc, lead) => {
    const key = lead.callStatusName?.trim() || 'Unset'
    acc[key] = (acc[key] ?? 0) + 1
    return acc
  }, {})
}

export function buildLeadSourceBreakdown(leads: Lead[]) {
  const map = new Map<string, number>()
  leads.forEach((lead) => {
    map.set(lead.source, (map.get(lead.source) ?? 0) + 1)
  })
  return Array.from(map.entries())
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
}

export type LeadActivityRow = LeadActivity & {
  leadId: string
  leadName: string
  companyName: string
}

export function recentLeadActivities(leads: Lead[], limit = 8): LeadActivityRow[] {
  return leads
    .flatMap((lead) =>
      lead.activities.map((activity) => ({
        ...activity,
        leadId: lead.id,
        leadName: lead.leadName,
        companyName: lead.companyName,
      })),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, limit)
}

export function leadsNeedingAttention(leads: Lead[]): Lead[] {
  const now = Date.now()
  return leads.filter((lead) => {
    if (!lead.assignedEmployeeId) return true
    if (lead.priority === 'High') {
      const updated = new Date(lead.updatedAt).getTime()
      if (Number.isFinite(updated) && now - updated > WEEK_MS) return true
    }
    return false
  })
}

export function countDuplicatePairs(leads: Lead[]): number {
  return collectLeadDuplicatePairs(leads).length
}

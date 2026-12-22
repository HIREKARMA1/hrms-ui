import type { LeadsAdminOverviewResult } from '../api/leadsApi.types'
import type { Lead } from '../types/lead'
import type { LeadActivityRow } from './leadsOverviewInsights'
import { mapBackendLeadToUi } from './mapLeadFromApi'

export function adminAttentionLeads(data: LeadsAdminOverviewResult): Lead[] {
  return data.needsAttention.map(mapBackendLeadToUi)
}

export function adminActivityRows(data: LeadsAdminOverviewResult): LeadActivityRow[] {
  return data.recentActivity.map((item) => ({
    id: item.id,
    type: item.type,
    summary: item.summary,
    createdAt: item.createdAt,
    createdBy: item.createdBy,
    leadId: item.leadId,
    leadName: item.leadName,
    companyName: item.leadName,
  }))
}

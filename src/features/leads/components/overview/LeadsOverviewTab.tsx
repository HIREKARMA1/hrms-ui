import { useMemo } from 'react'
import { Activity, AlertTriangle, Filter, GitBranch } from 'lucide-react'

import { cn } from '@/lib/utils'
import type { UserRole } from '@/features/leave/constants/userRoles'
import {
  isEmployeeExperience,
  isHrAdminExperience,
  isManagerExperience,
  isSuperAdminExperience,
} from '@/features/leave/constants/userRoles'

import {
  useGetLeadEmployeeAnalyticsQuery,
  useGetLeadsAdminOverviewQuery,
} from '../../api/leadsApi'
import { useListLeadCallStatusesQuery } from '../../api/leadCallStatusesApi'
import type { LeadsListScope } from '../../constants/leadsDemoActor'
import type { LeadsPageTabId } from '../../hooks/useLeadsPageTabs'
import { useLeadsScope } from '../../hooks/useLeadsScope'
import { adminActivityRows, adminAttentionLeads } from '../../utils/leadsAdminOverview'
import { summarizeLeads } from '../../utils/summarizeLeads'
import {
  buildLeadCallStatusFunnel,
  buildLeadSourceBreakdown,
  countDuplicatePairs,
  countLeadsByCallStatus,
  leadsNeedingAttention,
  recentLeadActivities,
} from '../../utils/leadsOverviewInsights'
import { LeadsNeedsAttentionList } from './LeadsNeedsAttentionList'
import { LeadsOverviewCard } from './LeadsOverviewCard'
import { LeadsPipelineFunnelCard } from './LeadsOverviewCharts'
import { LeadsSourceDonutCard } from './LeadsSourceDonutCard'
import { LeadsOverviewHero } from './LeadsOverviewHero'
import { LeadsOverviewKpiGrid } from './LeadsOverviewKpiGrid'
import { LeadsOverviewQuickActions } from './LeadsOverviewQuickActions'
import { LeadsRecentActivityList } from './LeadsRecentActivityList'
import { LeadsStatusSnapshot } from './LeadsStatusSnapshot'
import { OVERVIEW_PAGE_INNER, OVERVIEW_PAGE_SHELL } from './leadsOverviewUi'

type LeadsOverviewTabProps = {
  role: UserRole
  onNavigate?: (tab: LeadsPageTabId) => void
  onOpenCreate?: () => void
  onOpenLead?: (leadId: string) => void
}

export function LeadsOverviewTab({
  role,
  onNavigate,
  onOpenCreate,
  onOpenLead,
}: LeadsOverviewTabProps) {
  const scope: LeadsListScope = isEmployeeExperience(role)
    ? 'my'
    : isManagerExperience(role)
      ? 'team'
      : 'org'
  const { scopedLeads, canViewAnalytics } = useLeadsScope(role, scope)
  const showAdmin = isHrAdminExperience(role) || isSuperAdminExperience(role)
  const teamView = isManagerExperience(role)
  const leadsListTab: LeadsPageTabId = showAdmin
    ? 'All Leads'
    : teamView
      ? 'Team Leads'
      : 'My Leads'

  const { data: callStatusesPage } = useListLeadCallStatusesQuery(
    { isActive: true },
    { skip: !canViewAnalytics },
  )
  const { data: employeeAnalytics } = useGetLeadEmployeeAnalyticsQuery(undefined, {
    skip: !canViewAnalytics,
  })
  const { data: adminOverview } = useGetLeadsAdminOverviewQuery(undefined, {
    skip: !canViewAnalytics,
  })

  const callStatusNames = (callStatusesPage?.items ?? []).map((item) => item.name)
  const localSummary = summarizeLeads(scopedLeads)
  const localCallStatusCounts = countLeadsByCallStatus(scopedLeads)
  const localFunnel = buildLeadCallStatusFunnel(scopedLeads, callStatusNames)

  // Prefer live employee-analytics totals so Status snapshot reflects the full
  // readable pipeline (manager team / org), not only the current list page.
  const liveStatusRows = useMemo(() => {
    const totals = employeeAnalytics?.totals.byCallStatus
    if (!totals?.length) return null

    const counts = new Map(totals.map((row) => [row.name, row.count]))
    if (callStatusNames.length > 0) {
      return callStatusNames.map((name) => ({
        status: name,
        count: counts.get(name) ?? 0,
      }))
    }

    return [...totals]
      .map((row) => ({ status: row.name, count: row.count }))
      .sort((a, b) => b.count - a.count || a.status.localeCompare(b.status))
  }, [callStatusNames, employeeAnalytics?.totals.byCallStatus])

  const snapshotRows = liveStatusRows ?? localFunnel
  const funnel = liveStatusRows ?? localFunnel
  const callStatusCounts = useMemo(() => {
    if (!liveStatusRows) return localCallStatusCounts
    return liveStatusRows.reduce<Record<string, number>>((acc, row) => {
      acc[row.status] = row.count
      return acc
    }, {})
  }, [liveStatusRows, localCallStatusCounts])

  // Org-wide numbers from the server; the loaded list page is only a fallback while it loads.
  const sources = adminOverview?.sources ?? buildLeadSourceBreakdown(scopedLeads)
  const attention = adminOverview
    ? adminAttentionLeads(adminOverview)
    : leadsNeedingAttention(scopedLeads)
  const activity = adminOverview
    ? adminActivityRows(adminOverview)
    : recentLeadActivities(scopedLeads, 10)
  const duplicateCount = adminOverview?.duplicatePairs ?? countDuplicatePairs(scopedLeads)
  const recentLeads = [...scopedLeads].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  const withResponse = liveStatusRows
    ? liveStatusRows
        .filter((row) => row.status !== 'Unset' && row.count > 0)
        .reduce((sum, row) => sum + row.count, 0)
    : scopedLeads.filter((lead) => Boolean(lead.callStatusName?.trim())).length

  const summary = {
    ...localSummary,
    total: employeeAnalytics?.totals.total ?? localSummary.total,
    withResponse,
    byCallStatus: callStatusCounts,
  }

  return (
    <div className={OVERVIEW_PAGE_SHELL}>
      <div className={OVERVIEW_PAGE_INNER}>
        <LeadsOverviewHero>
          <LeadsOverviewKpiGrid
            summary={summary}
            teamView={teamView}
            onNavigate={
              onNavigate
                ? (target) => {
                    if (target === 'all') {
                      onNavigate(leadsListTab)
                      return
                    }
                    onNavigate(showAdmin ? 'All Leads' : 'My Leads')
                  }
                : undefined
            }
          />
          {onNavigate ? (
            <LeadsOverviewQuickActions
              duplicateCount={showAdmin ? duplicateCount : 0}
              showAdminLinks={showAdmin}
              onCreate={onOpenCreate}
              onNavigate={onNavigate}
            />
          ) : null}
        </LeadsOverviewHero>

        {canViewAnalytics ? (
          <LeadsStatusSnapshot
            rows={snapshotRows}
            onViewLeads={onNavigate ? () => onNavigate(leadsListTab) : undefined}
          />
        ) : null}

        <div className="grid items-stretch gap-5 min-[900px]:grid-cols-2">
          <LeadsOverviewCard
            variant="overview"
            icon={AlertTriangle}
            iconVariant="overview-amber"
            title="Needs attention"
            subtitle="Unassigned or stale high-priority leads"
            className="h-full"
            bodyClassName="p-0"
          >
            <LeadsNeedsAttentionList
              leads={attention}
              fallbackLeads={recentLeads}
              onOpenLead={(id) => onOpenLead?.(id)}
              onViewAll={
                onNavigate
                  ? () => onNavigate(showAdmin ? 'All Leads' : 'Team Leads')
                  : undefined
              }
              onCreate={onOpenCreate}
            />
          </LeadsOverviewCard>

          {canViewAnalytics ? (
            <LeadsOverviewCard
              variant="overview"
              icon={GitBranch}
              title="Status breakdown"
              subtitle="Active call statuses"
              className="h-full"
            >
              <LeadsPipelineFunnelCard
                data={funnel}
                onStatusClick={() => onNavigate?.(leadsListTab)}
              />
            </LeadsOverviewCard>
          ) : null}
        </div>

        <div className="grid min-h-0 items-stretch gap-5 min-[900px]:grid-cols-3">
          <LeadsOverviewCard
            variant="overview"
            icon={Activity}
            title="Recent activity"
            subtitle="Latest updates across leads"
            className={cn(
              'h-full min-h-0',
              canViewAnalytics ? 'min-[900px]:col-span-2' : 'min-[900px]:col-span-3',
            )}
            bodyClassName="flex min-h-0 flex-col"
          >
            <LeadsRecentActivityList items={activity} onOpenLead={(id) => onOpenLead?.(id)} />
          </LeadsOverviewCard>

          {canViewAnalytics ? (
            <LeadsOverviewCard
              variant="overview"
              icon={Filter}
              title="Leads by source"
              subtitle="Share of pipeline"
              className="h-full min-h-0"
            >
              <LeadsSourceDonutCard data={sources} />
            </LeadsOverviewCard>
          ) : null}
        </div>
      </div>
    </div>
  )
}

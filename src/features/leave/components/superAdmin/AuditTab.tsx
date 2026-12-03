/**
 * Super Admin audit log for leave settings and batch job history.
 */

import { Link, useLocation } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { AdminWorkspaceNotice } from '@/features/rbac/components/AdminWorkspaceNotice'
import { adminWorkspaceFromPath } from '@/features/rbac/utils/adminWorkspaceFromPath'

import { useLeave } from '../../hooks/useLeave'
import { superAdminAuditInsights } from '../../utils/superAdminAuditInsights'
import { LeaveTabHeader } from '../LeaveTabHeader'
import { HistorySettingsSection } from '../settings/sections/HistorySettingsSection'
import { LeaveEmptyState } from '../shared/LeaveEmptyState'
import { AuditTabOverview } from './AuditTabOverview'
import { LeaveAuditPoliciesSection } from './LeaveAuditPoliciesSection'

export function AuditTab() {
  const { snapshot } = useLeave()
  const { pathname } = useLocation()
  const workspace = adminWorkspaceFromPath(pathname) ?? '/superadmin'
  if (!snapshot) return null

  const insights = superAdminAuditInsights(snapshot)
  const serverMode = Boolean(snapshot.api)

  return (
    <div className="space-y-6">
      <LeaveTabHeader
        title="Audit"
        subtitle={
          serverMode
            ? 'Compliance view for leave policy and batch activity when the server exposes audit history.'
            : 'Append-only history of saved leave policy changes in the demo workspace.'
        }
      />
      {serverMode ? (
        <AdminWorkspaceNotice title="Audit history API pending" variant="read-only">
          Leave policy is applied through Leave Settings on the server. Centralized settings change and batch run history
          will appear here when audit endpoints are available.
          <div className="pt-2">
            <Button type="button" variant="outline" size="sm" asChild>
              <Link to={`${workspace}/leave/settings`}>Open leave settings</Link>
            </Button>
          </div>
        </AdminWorkspaceNotice>
      ) : null}
      {!serverMode ? <AuditTabOverview insights={insights} /> : null}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-semibold text-hrms-navy">Settings change log</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          {serverMode ? (
            <LeaveEmptyState message="No settings change log returned from the server yet." />
          ) : (
            <HistorySettingsSection />
          )}
        </CardContent>
      </Card>
      {serverMode ? (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold text-hrms-navy">Policy configuration</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <LeaveAuditPoliciesSection />
          </CardContent>
        </Card>
      ) : null}
      {!serverMode && (snapshot.accrualRuns.length > 0 || snapshot.yearEndRuns.length > 0) && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold text-hrms-navy">Recorded batch jobs</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-0 text-sm text-hrms-text-secondary">
            {snapshot.accrualRuns.length > 0 ? (
              <p>
                <span className="font-medium text-hrms-navy">Accrual runs: </span>
                {snapshot.accrualRuns.join(', ')}
              </p>
            ) : null}
            {snapshot.yearEndRuns.length > 0 ? (
              <p>
                <span className="font-medium text-hrms-navy">Year-end runs: </span>
                {snapshot.yearEndRuns.join(', ')}
              </p>
            ) : null}
          </CardContent>
        </Card>
      )}
    </div>
  )
}

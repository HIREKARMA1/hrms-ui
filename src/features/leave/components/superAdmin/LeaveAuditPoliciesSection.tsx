/**
 * Server-backed leave policy configuration visible on Super Admin Audit (Swagger: leave-policies).
 */

import { useListAccrualPoliciesQuery, useListCarryForwardPoliciesQuery } from '../../api/leaveApi'
import { LEAVE_TABLE_THEAD } from '../shared/leaveUi'
import { LeaveInlineLoading } from '../shared/LeaveServerNotice'
import { LeaveEmptyState } from '../shared/LeaveEmptyState'

export function LeaveAuditPoliciesSection() {
  const accrual = useListAccrualPoliciesQuery({ page: 1, limit: 50 })
  const carry = useListCarryForwardPoliciesQuery({ page: 1, limit: 50 })

  if (accrual.isLoading || carry.isLoading) {
    return <LeaveInlineLoading label="Loading leave policies from the server…" />
  }

  if (accrual.isError && carry.isError) {
    return (
      <LeaveEmptyState message="Could not load leave policies. Check leave_policies:read permission." />
    )
  }

  const accrualRows = accrual.data?.items ?? []
  const carryRows = carry.data?.items ?? []

  return (
    <div className="space-y-6">
      <section aria-label="Accrual policies">
        <h3 className="text-sm font-semibold text-hrms-navy">Accrual policies</h3>
        {accrualRows.length === 0 ? (
          <p className="mt-2 text-sm text-hrms-text-secondary">No accrual policies configured.</p>
        ) : (
          <div className="mt-2 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className={LEAVE_TABLE_THEAD}>
                <tr>
                  {['Leave type', 'Frequency', 'Amount', 'Active'].map((head) => (
                    <th key={head} className="px-2 py-2 font-medium">
                      {head}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {accrualRows.map((row) => (
                  <tr key={row.id} className="border-t border-hrms-border/60">
                    <td className="px-2 py-2">{row.leaveType?.name ?? row.leaveTypeId}</td>
                    <td className="px-2 py-2">{row.frequency}</td>
                    <td className="px-2 py-2 tabular-nums">{row.accrualAmount}</td>
                    <td className="px-2 py-2">{row.isActive ? 'Yes' : 'No'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section aria-label="Carry-forward policies">
        <h3 className="text-sm font-semibold text-hrms-navy">Carry-forward policies</h3>
        {carryRows.length === 0 ? (
          <p className="mt-2 text-sm text-hrms-text-secondary">No carry-forward policies configured.</p>
        ) : (
          <div className="mt-2 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className={LEAVE_TABLE_THEAD}>
                <tr>
                  {['Leave type', 'Max carry', 'Expiry months', 'Active'].map((head) => (
                    <th key={head} className="px-2 py-2 font-medium">
                      {head}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {carryRows.map((row) => (
                  <tr key={row.id} className="border-t border-hrms-border/60">
                    <td className="px-2 py-2">{row.leaveType?.name ?? row.leaveTypeId}</td>
                    <td className="px-2 py-2 tabular-nums">{row.maxCarryForwardDays}</td>
                    <td className="px-2 py-2 tabular-nums">{row.expiryMonths ?? '—'}</td>
                    <td className="px-2 py-2">{row.isActive ? 'Yes' : 'No'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
/**
 * Leave Policy: active leave types merged with company entitlement defaults.
 */

import { Pencil, Trash2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'

import type { BackendGrantMode } from '../../api/leaveApi.types'
import type { LeaveTypeOption } from '../../api/leaveMappers'
import type { LeaveTypeWithEntitlementRow } from '../../utils/mergeLeaveTypesWithEntitlementDefaults'
import { LeaveStatusPill } from '../LeaveStatusPill'
import { LeaveTypeChip } from '../LeaveTypeChip'
import { LeaveErrorState } from '../LeaveErrorState'
import { LeaveEmptyState } from '../shared/LeaveEmptyState'
import { LeaveInlineLoading } from '../shared/LeaveServerNotice'
import { LEAVE_SECONDARY_BUTTON, LEAVE_TABLE_THEAD } from '../shared/leaveUi'

function grantModeShort(mode: BackendGrantMode): string {
  return mode === 'MONTHLY_ACCRUAL' ? 'Monthly' : 'Annual'
}

function formatMaxDays(max: number | null | undefined): string {
  if (max == null) return '∞'
  return String(max)
}

const TH =
  'px-4 py-3 text-left text-xs font-semibold text-hrms-text-secondary whitespace-nowrap align-bottom'
const TH_R = `${TH} text-right`
const TD = 'px-4 py-3 align-middle text-sm'
const TD_R = `${TD} text-right tabular-nums`

function CatalogPill({ label, tone }: { label: string; tone: 'neutral' | 'paid' | 'unpaid' }) {
  const tones = {
    neutral: 'bg-hrms-muted-bg text-hrms-text-secondary',
    paid: 'bg-hrms-success/10 text-hrms-success',
    unpaid: 'bg-hrms-muted-bg text-hrms-text-muted',
  }
  return (
    <span className={cn('inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium leading-none', tones[tone])}>
      {label}
    </span>
  )
}

type Props = {
  rows: LeaveTypeWithEntitlementRow[]
  showEntitlements: boolean
  canManage: boolean
  isFetching: boolean
  defaultsLoadError: boolean
  addButtonLabel: string | null
  onAddClick: () => void
  onEditRow: (row: LeaveTypeWithEntitlementRow) => void
  onDelete: (type: LeaveTypeOption) => void
  onRetry: () => void
  errorMessage: string
}

export function LeavePolicyDefaultsCard({
  rows,
  showEntitlements,
  canManage,
  isFetching,
  defaultsLoadError,
  addButtonLabel,
  onAddClick,
  onEditRow,
  onDelete,
  onRetry,
  errorMessage,
}: Props) {
  return (
    <Card className="overflow-hidden border-hrms-border shadow-sm">
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 border-b border-hrms-border pb-3">
        <div className="min-w-0 flex-1">
          <CardTitle className="text-base font-semibold text-hrms-navy">Leave Policy</CardTitle>
          <p className="mt-1 max-w-2xl text-xs font-normal leading-relaxed text-hrms-text-muted">
            Catalog rules and company entitlements per leave type. Used when assigning with “use company defaults”.
          </p>
        </div>
        {addButtonLabel ? (
          <Button type="button" size="sm" className="shrink-0" onClick={onAddClick}>
            {addButtonLabel}
          </Button>
        ) : null}
      </CardHeader>
      <CardContent className="space-y-0 p-0">
        {defaultsLoadError ? (
          <div className="p-4">
            <LeaveErrorState message={errorMessage} onRetry={onRetry} />
          </div>
        ) : null}
        {isFetching && rows.length === 0 ? (
          <div className="px-5 py-6">
            <LeaveInlineLoading label="Loading leave policies…" />
          </div>
        ) : rows.length === 0 && !defaultsLoadError ? (
          <div className="p-4">
            <LeaveEmptyState message="No active leave types. Add a leave type and policy to get started." />
          </div>
        ) : rows.length > 0 ? (
          <div className="max-w-full overflow-x-auto px-1 pb-2">
            <table className="w-full min-w-[44rem] border-collapse text-sm">
              <thead className={cn(LEAVE_TABLE_THEAD, 'sticky top-0 z-[1]')}>
                {showEntitlements ? (
                  <>
                    <tr className="border-b border-hrms-border/40">
                      <th className={TH} rowSpan={2}>
                        Leave type
                      </th>
                      <th className={TH} rowSpan={2}>
                        Rules
                      </th>
                      <th className={cn(TH, 'border-b border-hrms-border/30 text-center')} colSpan={4}>
                        Company policy
                      </th>
                      <th className={cn(TH_R, 'border-b border-hrms-border/30 text-center')} colSpan={2}>
                        Usage
                      </th>
                      {canManage ? (
                        <th className={cn(TH_R, 'align-bottom')} rowSpan={2}>
                          Actions
                        </th>
                      ) : null}
                    </tr>
                    <tr className="border-b border-hrms-border/80">
                      <th className={TH_R}>Annual</th>
                      <th className={TH_R}>Monthly</th>
                      <th className={TH}>Grant</th>
                      <th className={TH}>Status</th>
                      <th className={TH_R}>Req.</th>
                      <th className={TH_R}>Bal.</th>
                    </tr>
                  </>
                ) : (
                  <tr className="border-b border-hrms-border/80">
                    <th className={TH}>Leave type</th>
                    <th className={TH}>Rules</th>
                    <th className={TH_R}>Requests</th>
                    <th className={TH_R}>Balances</th>
                    {canManage ? <th className={TH_R}>Actions</th> : null}
                  </tr>
                )}
              </thead>
              <tbody>
                {rows.map(({ type, default: entDefault }) => (
                  <tr
                    key={type.id}
                    className="border-b border-hrms-border/40 transition-colors last:border-b-0 hover:bg-hrms-row-hover/70"
                  >
                    <td className={TD}>
                      <div className="flex min-w-[10rem] max-w-[14rem] items-center gap-2">
                        <LeaveTypeChip code={type.code} abbreviated />
                        <span
                          className="truncate font-medium text-hrms-navy"
                          title={type.description ? `${type.name} — ${type.description}` : type.name}
                        >
                          {type.name}
                        </span>
                      </div>
                    </td>
                    <td className={TD}>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <CatalogPill label={type.isPaid ? 'Paid' : 'Unpaid'} tone={type.isPaid ? 'paid' : 'unpaid'} />
                        <CatalogPill
                          label={type.requiresApproval ? 'Approval' : 'Auto'}
                          tone="neutral"
                        />
                        <span className="text-xs tabular-nums text-hrms-text-secondary">
                          Max <span className="font-medium text-hrms-navy">{formatMaxDays(type.maxAllowedDays)}</span>
                        </span>
                      </div>
                    </td>
                    {showEntitlements ? (
                      entDefault ? (
                        <>
                          <td className={cn(TD_R, 'font-medium text-hrms-navy')}>{entDefault.annualEntitlement}</td>
                          <td className={cn(TD_R, 'font-medium text-hrms-navy')}>{entDefault.monthlyAccrualAmount}</td>
                          <td className={cn(TD, 'text-hrms-text-secondary')}>{grantModeShort(entDefault.grantMode)}</td>
                          <td className={TD}>
                            <LeaveStatusPill status={entDefault.isActive ? 'Active' : 'Inactive'} />
                          </td>
                        </>
                      ) : (
                        <td colSpan={4} className={cn(TD, 'text-xs text-hrms-text-muted')}>
                          No company policy — use Edit to configure entitlements
                        </td>
                      )
                    ) : null}
                    <td className={cn(TD_R, 'text-hrms-text-secondary')}>{type.requestCount}</td>
                    <td className={cn(TD_R, 'text-hrms-text-secondary')}>{type.balanceCount}</td>
                    {canManage ? (
                      <td className={cn(TD, 'text-right')}>
                        <div className="flex shrink-0 flex-nowrap items-center justify-end gap-1.5">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className={cn(LEAVE_SECONDARY_BUTTON, 'h-8 gap-1.5 px-2.5')}
                            onClick={() => onEditRow({ type, default: entDefault })}
                          >
                            <Pencil className="h-3.5 w-3.5 shrink-0" aria-hidden />
                            Edit
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-8 w-8 shrink-0 border-hrms-border p-0 text-hrms-danger hover:bg-red-50"
                            aria-label={`Delete ${type.name}`}
                            title="Delete leave type"
                            onClick={() => onDelete(type)}
                          >
                            <Trash2 className="h-4 w-4" aria-hidden />
                          </Button>
                        </div>
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}
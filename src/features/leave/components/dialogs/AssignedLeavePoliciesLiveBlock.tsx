/**
 * Assigned policies from GET /employee-leave-policies for one employee.
 */

import { Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { getApiErrorMessage } from '@/services/api/errors'

import { useGetEmployeeLeavePoliciesQuery } from '../../api/employeeLeavePoliciesApi'
import { useEmployeeLeavePolicyActions } from '../../hooks/useEmployeeLeavePolicyActions'
import { useLeavePermissions } from '../../hooks/useLeavePermissions'
import { useLeaveToast } from '../../hooks/useLeaveToast'
import type { AssignedLeavePolicyTableRow } from '../../types/api/employeeLeavePolicyList.types'
import { buildDeactivateEmployeeLeavePolicyBody } from '../../utils/buildDeactivateEmployeeLeavePolicyBody'
import { mapApiEmployeeLeavePolicyListToRows } from '../../utils/mapApiEmployeeLeavePolicyList'
import { LeaveStatusPill } from '../LeaveStatusPill'
import { LeaveTypeChip } from '../LeaveTypeChip'
import {
  LeaveDialogBody,
  LeaveDialogCloseButton,
  LeaveDialogContent,
  LeaveDialogFooter,
  LeaveDialogFooterActions,
  LeaveDialogHeader,
  LeaveDialogRoot,
} from '../shared/LeaveDialog'
import { LEAVE_TABLE_THEAD } from '../shared/leaveUi'

type AssignedLeavePoliciesLiveBlockProps = {
  employeeId: string
  year: number
  enabled: boolean
}

export function AssignedLeavePoliciesLiveBlock({
  employeeId,
  year,
  enabled,
}: AssignedLeavePoliciesLiveBlockProps) {
  const { canUpdatePolicyDefaults } = useLeavePermissions()
  const { showToast } = useLeaveToast()
  const policyActions = useEmployeeLeavePolicyActions()
  const [removeTarget, setRemoveTarget] = useState<AssignedLeavePolicyTableRow | null>(null)
  const [removing, setRemoving] = useState(false)
  const [removeError, setRemoveError] = useState<string | null>(null)

  const { data, isError, error, isFetching } = useGetEmployeeLeavePoliciesQuery(
    { employeeId, year, page: 1, limit: 100 },
    { skip: !enabled },
  )

  const rows = useMemo(() => {
    if (!data || isError) return []
    return mapApiEmployeeLeavePolicyListToRows(data)
  }, [data, isError])

  const errorMessage =
    enabled && isError
      ? getApiErrorMessage(error, 'Unable to load assigned leave policies from the server.')
      : null

  const canRemove = canUpdatePolicyDefaults

  async function confirmRemove() {
    if (!removeTarget) return
    const built = buildDeactivateEmployeeLeavePolicyBody(employeeId, removeTarget)
    if (!built.ok) {
      setRemoveError(built.error)
      return
    }
    setRemoving(true)
    setRemoveError(null)
    const result = await policyActions.assignPolicy(built.body)
    setRemoving(false)
    if (!result.ok) {
      setRemoveError(result.message)
      return
    }
    showToast(
      `${removeTarget.leaveTypeName} removed for ${year}. The assignment is inactive; balance history is unchanged.`,
    )
    setRemoveTarget(null)
  }

  if (!enabled) return null

  return (
  <>
    <div className="space-y-2 rounded-xl border border-hrms-border bg-hrms-muted-bg/30 p-3">
      <p className="text-xs font-semibold text-hrms-navy">Assigned policies (live)</p>
      <p className="text-[11px] text-hrms-text-muted">
        Entitlements for {year} (assigned policies for this employee).
      </p>
      {errorMessage ? (
        <p
          className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900"
          role="alert"
        >
          {errorMessage}
        </p>
      ) : null}
      {isFetching ? (
        <p className="text-xs text-hrms-text-muted">Loading assigned policies…</p>
      ) : null}
      {!isFetching && rows.length === 0 ? (
        <p className="text-xs text-hrms-text-muted">No assigned policies returned for this employee.</p>
      ) : (
        <div className="min-w-0 overflow-x-auto">
          <table className="w-full min-w-[34rem] text-left text-xs">
            <thead className={LEAVE_TABLE_THEAD}>
              <tr>
                {['Leave type', 'Grant mode', 'Entitlement', 'Effective', 'Defaults', 'Status', ...(canRemove ? [''] : [])].map(
                  (head, index) => (
                    <th
                      key={head || `actions-${index}`}
                      className={`px-2 py-2 font-semibold ${head === '' ? 'w-10 text-right' : ''}`}
                    >
                      {head}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-b border-hrms-border/40">
                  <td className="px-2 py-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <LeaveTypeChip code={row.leaveTypeCode} abbreviated />
                      <span>{row.leaveTypeName}</span>
                    </div>
                  </td>
                  <td className="px-2 py-2 font-normal text-hrms-text-secondary">{row.grantMode}</td>
                  <td className="px-2 py-2 font-normal tabular-nums">{row.entitlementDetail}</td>
                  <td className="whitespace-nowrap px-2 py-2 font-normal">{row.effectiveRange}</td>
                  <td className="px-2 py-2 font-normal">{row.useCompanyDefaults ? 'Yes' : 'No'}</td>
                  <td className="px-2 py-2">
                    <LeaveStatusPill status={row.active ? 'Active' : 'Inactive'} />
                  </td>
                  {canRemove ? (
                    <td className="px-2 py-2 text-right">
                      {row.active ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-red-600 hover:bg-red-50 hover:text-red-700"
                          aria-label={`Remove ${row.leaveTypeName} policy`}
                          onClick={() => {
                            setRemoveError(null)
                            setRemoveTarget(row)
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      ) : null}
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>

    <LeaveDialogRoot open={Boolean(removeTarget)} onOpenChange={(open) => !open && setRemoveTarget(null)}>
      <LeaveDialogContent size="sm">
        <LeaveDialogHeader
          title="Remove leave policy?"
          subtitle={
            removeTarget
              ? `${removeTarget.leaveTypeName} · ${year}`
              : undefined
          }
        />
        <LeaveDialogBody className="space-y-2 text-sm text-hrms-text-secondary">
          <p>
            This deactivates the assignment for this employee. Accrual stops; existing balance and leave history stay
            on record.
          </p>
          {removeError ? (
            <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">
              {removeError}
            </p>
          ) : null}
        </LeaveDialogBody>
        <LeaveDialogFooter>
          <LeaveDialogFooterActions
            primaryLabel="Remove policy"
            primaryVariant="danger"
            loading={removing}
            primaryDisabled={!removeTarget}
            onPrimary={() => void confirmRemove()}
          />
        </LeaveDialogFooter>
        <LeaveDialogCloseButton />
      </LeaveDialogContent>
    </LeaveDialogRoot>
  </>
  )
}
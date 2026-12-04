/**
 * Server Leave Settings: leave catalog + company entitlement defaults (merged),
 * approval workflows.
 */

import { Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'

import {
  getLeaveErrorMessage,
  useCreateLeaveTypeMutation,
  useDeleteLeaveTypeMutation,
  useListLeavePolicyDefaultsQuery,
  useUpdateLeavePolicyDefaultMutation,
  useUpdateLeaveTypeMutation,
} from '../../api/leaveApi'
import { formatLeaveTypeSaveError } from '../../utils/formatLeaveTypeSaveError'
import type { BackendLeavePolicyDefault, CreateLeaveTypeBody, UpdateLeaveTypeBody } from '../../api/leaveApi.types'
import type { LeaveTypeOption } from '../../api/leaveMappers'
import { useLeave } from '../../hooks/useLeave'
import { useLeavePermissions } from '../../hooks/useLeavePermissions'
import { useLeaveToast } from '../../hooks/useLeaveToast'
import { mergeActiveLeaveTypesWithDefaults } from '../../utils/mergeLeaveTypesWithEntitlementDefaults'
import { LeaveErrorState } from '../LeaveErrorState'
import { LeaveTabHeader } from '../LeaveTabHeader'
import { LeaveConfirmDialog } from '../shared/LeaveConfirmDialog'
import { LeaveEmptyState } from '../shared/LeaveEmptyState'
import { LeaveServerNotice } from '../shared/LeaveServerNotice'
import { LEAVE_SECONDARY_BUTTON, LEAVE_TABLE_THEAD } from '../shared/leaveUi'
import { ApiLeaveTypeDialog, type ApiLeaveTypeDialogMode } from './ApiLeaveTypeDialog'
import type { LeaveTypeDialogSubmitPayload } from './leaveTypeDialog/useApiLeaveTypeDialogState'
import { ApprovalWorkflowsLiveTable } from './ApprovalWorkflowsLiveTable'

const TH = 'px-3 py-2 font-semibold whitespace-nowrap'
const TD = 'px-3 py-2'

export function ApiLeaveSettingsTab() {
  const { snapshot, reload } = useLeave()
  const { showToast } = useLeaveToast()
  const permissions = useLeavePermissions()
  const canManage = permissions.canUpdateLeaveTypes
  const canEditDefaults = permissions.canUpdatePolicyDefaults
  const showEntitlements = permissions.canViewPolicyDefaults
  const defaultsQuery = useListLeavePolicyDefaultsQuery(undefined, { skip: !showEntitlements })
  const types = snapshot?.api?.leaveTypes ?? []

  const mergedRows = useMemo(
    () => mergeActiveLeaveTypesWithDefaults(types, defaultsQuery.data),
    [defaultsQuery.data, types],
  )

  const [createLeaveType] = useCreateLeaveTypeMutation()
  const [updateLeaveType] = useUpdateLeaveTypeMutation()
  const [deleteLeaveType] = useDeleteLeaveTypeMutation()
  const [updateLeavePolicyDefault] = useUpdateLeavePolicyDefaultMutation()

  const [dialog, setDialog] = useState<{
    mode: ApiLeaveTypeDialogMode
    type: LeaveTypeOption | null
    entitlementDefault: BackendLeavePolicyDefault | null
  } | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<LeaveTypeOption | null>(null)
  const [busy, setBusy] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  const catalogHeaders = ['Code', 'Name', 'Paid', 'Approval', 'Max days']
  const entitlementHeaders = showEntitlements
    ? ['Annual entitlement', 'Monthly accrual', 'Grant mode', 'Default status']
    : []
  const usageHeaders = ['Requests', 'Balances']
  const actionHeader = canManage ? ['Actions'] : []
  const tableHeaders = [...catalogHeaders, ...entitlementHeaders, ...usageHeaders, ...actionHeader]

  async function refreshCatalog() {
    await Promise.allSettled([reload(), showEntitlements ? defaultsQuery.refetch() : Promise.resolve()])
  }

  async function handleDialogSubmit(payload: LeaveTypeDialogSubmitPayload) {
    setBusy(true)
    setSaveError(null)
    try {
      if (payload.mode === 'create') {
        const created = await createLeaveType(payload.body as CreateLeaveTypeBody).unwrap()
        let entitlementSaved = false
        if (payload.entitlementBody && canEditDefaults) {
          const defaultsResult = await defaultsQuery.refetch()
          const defaults = defaultsResult.data ?? []
          const defaultRow = defaults.find((row) => row.leaveTypeId === created.id)
          if (defaultRow) {
            await updateLeavePolicyDefault({ id: defaultRow.id, body: payload.entitlementBody }).unwrap()
            entitlementSaved = true
          }
        }
        showToast(
          payload.entitlementBody
            ? entitlementSaved
              ? 'Leave type and company entitlement saved. You can assign this type to employees with “use company defaults”.'
              : 'Leave type created. Company entitlement was not stored — no server default row exists for this type yet.'
            : 'Leave type created.',
        )
      } else if (payload.id) {
        await updateLeaveType({ id: payload.id, body: payload.body as UpdateLeaveTypeBody }).unwrap()
        if (payload.entitlement) {
          await updateLeavePolicyDefault(payload.entitlement).unwrap()
        }
        showToast(
          payload.entitlement
            ? 'Leave type and company entitlement saved. Existing employee balances were not changed.'
            : payload.entitlementUnsaved
              ? 'Leave type saved. Company entitlement was not stored — no server default row exists for this type yet.'
              : 'Leave type updated.',
        )
      }
      setDialog(null)
      await refreshCatalog()
    } catch (error) {
      const message =
        (payload.entitlement || payload.entitlementBody) && (payload.mode === 'edit' || payload.mode === 'create')
          ? getLeaveErrorMessage(error, 'Could not save the leave type or entitlement.')
          : formatLeaveTypeSaveError(error)
      setSaveError(message)
      showToast('Could not save. See the message in the dialog.')
    } finally {
      setBusy(false)
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return
    setBusy(true)
    try {
      await deleteLeaveType(deleteTarget.id).unwrap()
      const inUse = deleteTarget.requestCount > 0 || deleteTarget.balanceCount > 0
      showToast(
        inUse
          ? 'Leave type removed from the catalog. Past leave records are kept on the server.'
          : 'Leave type deleted.',
      )
      setDeleteTarget(null)
      await refreshCatalog()
    } catch (error) {
      showToast(getLeaveErrorMessage(error, 'Could not delete the leave type.'))
    } finally {
      setBusy(false)
    }
  }

  const deleteDescription = deleteTarget
    ? deleteTarget.requestCount > 0 || deleteTarget.balanceCount > 0
      ? `${deleteTarget.name} (${deleteTarget.code}) has ${deleteTarget.requestCount} request(s) and ${deleteTarget.balanceCount} balance row(s). It will be removed from this list; existing leave history is kept.`
      : `Delete ${deleteTarget.name} (${deleteTarget.code})? This cannot be undone.`
    : ''

  const defaultsError = showEntitlements && defaultsQuery.isError && !defaultsQuery.data

  return (
    <div className="space-y-6">
      <LeaveTabHeader
        title="Leave settings"
        subtitle="Configure leave types, company entitlements, and approval workflows."
      />
      <LeaveServerNotice>
        Employees apply leave from balances after you assign policies. Entitlement defaults apply when assigning with
        “use company defaults”. Holidays and team coverage are not stored here yet.
      </LeaveServerNotice>
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b border-hrms-border pb-3">
          <div>
            <CardTitle className="text-base font-semibold text-hrms-navy">Leave types &amp; entitlements</CardTitle>
            <p className="mt-1 text-xs font-normal text-hrms-text-muted">
              One catalog row per active leave type. Company default columns power assign-policy shortcuts.
            </p>
          </div>
          {canManage ? (
            <Button
              type="button"
              size="sm"
              onClick={() => {
                setSaveError(null)
                setDialog({ mode: 'create', type: null, entitlementDefault: null })
              }}
            >
              Add leave type
            </Button>
          ) : null}
        </CardHeader>
        <CardContent className="min-w-0 overflow-x-auto p-0">
          {defaultsError ? (
            <div className="p-4">
              <LeaveErrorState
                message={getLeaveErrorMessage(defaultsQuery.error, 'Could not load entitlement defaults.')}
                onRetry={() => void defaultsQuery.refetch()}
              />
            </div>
          ) : null}
          {mergedRows.length === 0 ? (
            <LeaveEmptyState
              message={types.length > 0 ? 'No active leave types.' : 'No leave types are configured.'}
            />
          ) : (
            <table className="w-full text-left text-xs">
              <thead className={LEAVE_TABLE_THEAD}>
                <tr>
                  {tableHeaders.map((head) => (
                    <th key={head} className={TH}>
                      {head}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {mergedRows.map(({ type, default: entDefault }) => (
                  <tr key={type.id} className="border-b border-hrms-border/40">
                    <td className={`${TD} font-semibold text-hrms-navy`}>{type.code}</td>
                    <td className={TD}>
                      {type.name}
                      {type.description ? <span className="block text-hrms-text-muted">{type.description}</span> : null}
                    </td>
                    <td className={TD}>{type.isPaid ? 'Paid' : 'Unpaid'}</td>
                    <td className={TD}>{type.requiresApproval ? 'Required' : 'Auto'}</td>
                    <td className={`${TD} tabular-nums`}>{type.maxAllowedDays ?? 'No limit'}</td>
                    {showEntitlements ? (
                      entDefault ? (
                        <>
                          <td className={`${TD} tabular-nums`}>{entDefault.annualEntitlement}</td>
                          <td className={`${TD} tabular-nums`}>{entDefault.monthlyAccrualAmount}</td>
                          <td className={TD}>
                            {entDefault.grantMode === 'MONTHLY_ACCRUAL' ? 'Monthly accrual' : 'Annual grant'}
                          </td>
                          <td className={TD}>{entDefault.isActive ? 'Active' : 'Inactive'}</td>
                        </>
                      ) : (
                        <td colSpan={4} className={`${TD} text-hrms-text-muted`}>
                          No company default — assign entitlements manually or ask an admin to seed a default on the
                          server.
                        </td>
                      )
                    ) : null}
                    <td className={`${TD} tabular-nums`}>{type.requestCount}</td>
                    <td className={`${TD} tabular-nums`}>{type.balanceCount}</td>
                    {canManage ? (
                      <td className={TD}>
                        <div className="flex flex-wrap items-center gap-2">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className={cn(LEAVE_SECONDARY_BUTTON, 'h-8')}
                            onClick={() => {
                              setSaveError(null)
                              setDialog({ mode: 'edit', type, entitlementDefault: entDefault })
                            }}
                          >
                            Edit
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-8 border-hrms-border text-hrms-danger hover:bg-red-50"
                            aria-label={`Delete ${type.name}`}
                            title="Delete leave type"
                            onClick={() => setDeleteTarget(type)}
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
          )}
        </CardContent>
      </Card>
      <ApprovalWorkflowsLiveTable leaveTypes={types} />
      <ApiLeaveTypeDialog
        open={dialog != null}
        mode={dialog?.mode ?? 'create'}
        initial={dialog?.type ?? null}
        entitlementDefault={dialog?.entitlementDefault ?? null}
        canEditEntitlement={canEditDefaults}
        saveError={saveError}
        onOpenChange={(open) => {
          if (!open) {
            setDialog(null)
            setSaveError(null)
          }
        }}
        onSubmit={(payload) => void handleDialogSubmit(payload)}
        loading={busy}
      />
      <LeaveConfirmDialog
        open={deleteTarget != null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete leave type?"
        description={deleteDescription}
        confirmLabel="Delete"
        loading={busy}
        danger
        onConfirm={() => void confirmDelete()}
      />
    </div>
  )
}
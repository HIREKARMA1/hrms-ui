/**
 * Server Leave Settings: leave type catalog CRUD (GET/POST/PATCH/DELETE
 * /leave-types), approval workflows, and company entitlement defaults
 * (GET/POST/PATCH /employee-leave-policies/defaults).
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
  useUpsertLeavePolicyDefaultMutation,
} from '../../api/leaveApi'
import { formatLeaveTypeSaveError } from '../../utils/formatLeaveTypeSaveError'
import type {
  BackendLeavePolicyDefault,
  CreateLeaveTypeBody,
  UpdateLeavePolicyDefaultBody,
  UpdateLeaveTypeBody,
  UpsertLeavePolicyDefaultBody,
} from '../../api/leaveApi.types'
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
import { ApiAddLeaveDialog, type AddLeaveSubmitPayload } from './ApiAddLeaveDialog'
import { ApiEntitlementDefaultDialog } from './ApiEntitlementDefaultDialog'
import {
  ApiLeavePolicyDefaultDialog,
  type LeavePolicyDefaultDialogSubmit,
} from './ApiLeavePolicyDefaultDialog'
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
  const canUpdateDefaults = permissions.canUpdatePolicyDefaults
  const canAddLeave = canManage && canUpdateDefaults
  const defaults = useListLeavePolicyDefaultsQuery(undefined, { skip: !permissions.canViewPolicyDefaults })
  const types = snapshot?.api?.leaveTypes ?? []

  const mergedRows = useMemo(
    () => mergeActiveLeaveTypesWithDefaults(types, defaultsQuery.data),
    [defaultsQuery.data, types],
  )

  const [createLeaveType] = useCreateLeaveTypeMutation()
  const [updateLeaveType] = useUpdateLeaveTypeMutation()
  const [deleteLeaveType] = useDeleteLeaveTypeMutation()
  const [upsertLeavePolicyDefault] = useUpsertLeavePolicyDefaultMutation()
  const [updateLeavePolicyDefault] = useUpdateLeavePolicyDefaultMutation()

  const [dialog, setDialog] = useState<{ mode: ApiLeaveTypeDialogMode; type: LeaveTypeOption | null } | null>(null)
  const [defaultCreateOpen, setDefaultCreateOpen] = useState(false)
  const [defaultEdit, setDefaultEdit] = useState<BackendLeavePolicyDefault | null>(null)
  const [addLeaveOpen, setAddLeaveOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<LeaveTypeOption | null>(null)
  const [busy, setBusy] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [defaultSaveError, setDefaultSaveError] = useState<string | null>(null)
  const [defaultBusy, setDefaultBusy] = useState(false)
  const [addLeaveSaveError, setAddLeaveSaveError] = useState<string | null>(null)
  const [addLeaveBusy, setAddLeaveBusy] = useState(false)

  async function handleDialogSubmit(payload: {
    mode: ApiLeaveTypeDialogMode
    id?: string
    body: CreateLeaveTypeBody | UpdateLeaveTypeBody
  }) {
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
      showToast('Could not save the leave type. See the message in the dialog.')
    } finally {
      setBusy(false)
    }
  }

  async function handleDefaultEditSubmit(payload: { id: string; body: UpdateLeavePolicyDefaultBody }) {
    setBusy(true)
    setDefaultSaveError(null)
    try {
      await updateLeavePolicyDefault(payload).unwrap()
      showToast('Entitlement default updated. Existing employee balances were not changed.')
      setDefaultEdit(null)
      await defaults.refetch()
    } catch (error) {
      const message = getLeaveErrorMessage(error, 'Could not update the entitlement default.')
      setDefaultSaveError(message)
      showToast('Could not save the entitlement default. See the message in the dialog.')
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

  async function handleDefaultCreateSubmit(payload: LeavePolicyDefaultDialogSubmit) {
    setDefaultBusy(true)
    setDefaultSaveError(null)
    try {
      if (!payload.body.leaveTypeId) {
        setDefaultSaveError('Select a leave type.')
        return
      }
      const body: UpsertLeavePolicyDefaultBody = {
        leaveTypeId: payload.body.leaveTypeId,
        annualEntitlement: payload.body.annualEntitlement,
        monthlyAccrualAmount: payload.body.monthlyAccrualAmount,
        grantMode: payload.body.grantMode,
        isActive: payload.body.isActive,
      }
      await upsertLeavePolicyDefault(body).unwrap()
      showToast('Entitlement default saved.')
      setDefaultCreateOpen(false)
      await defaults.refetch()
    } catch (error) {
      const message = getLeaveErrorMessage(error, 'Could not save the entitlement default.')
      setDefaultSaveError(message)
      showToast('Could not save the entitlement default. See the message in the dialog.')
    } finally {
      setDefaultBusy(false)
    }
  }

  async function handleAddLeaveSubmit(payload: AddLeaveSubmitPayload) {
    setAddLeaveBusy(true)
    setAddLeaveSaveError(null)
    try {
      const created = await createLeaveType(payload.leaveType).unwrap()
      try {
        await upsertLeavePolicyDefault({
          leaveTypeId: created.id,
          annualEntitlement: payload.entitlement.annualEntitlement,
          monthlyAccrualAmount: payload.entitlement.monthlyAccrualAmount,
          grantMode: payload.entitlement.grantMode,
          isActive: payload.entitlement.isActive,
        }).unwrap()
      } catch (error) {
        const message = getLeaveErrorMessage(
          error,
          'Leave type was created, but the entitlement default could not be saved. Use Add default to finish.',
        )
        setAddLeaveSaveError(message)
        showToast(message)
        await reload()
        await defaults.refetch()
        return
      }
      setAddLeaveOpen(false)
      showToast('Leave added with entitlement default.')
      await reload()
      await defaults.refetch()
    } catch (error) {
      const message = formatLeaveTypeSaveError(error)
      setAddLeaveSaveError(message)
      showToast('Could not add the leave. See the message in the dialog.')
    } finally {
      setAddLeaveBusy(false)
    }
  }

  const deleteDescription = deleteTarget
    ? deleteTarget.requestCount > 0 || deleteTarget.balanceCount > 0
      ? `${deleteTarget.name} (${deleteTarget.code}) has ${deleteTarget.requestCount} request(s) and ${deleteTarget.balanceCount} balance row(s). It will be removed from this list; existing leave history is kept.`
      : `Delete ${deleteTarget.name} (${deleteTarget.code})? This cannot be undone.`
    : ''

  const takenLeaveTypeIds = (defaults.data ?? []).map((item) => item.leaveTypeId)
  const defaultHeaders = [
    'Leave type',
    'Annual entitlement',
    'Monthly accrual',
    'Grant mode',
    'Status',
    ...(canUpdateDefaults ? ['Actions'] : []),
  ]

  return (
    <div className="space-y-6">
      <LeaveTabHeader title="Leave settings" subtitle="Manage leave types, approval workflows, and entitlement defaults on the server." />
      <LeaveServerNotice>
        Leave types, approval workflows, and entitlement defaults are saved to the server. Holidays, team coverage and notice rules are not stored here yet.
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
      {permissions.canViewPolicyDefaults ? (
        <Card>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b border-hrms-border pb-3">
            <CardTitle className="text-base font-semibold text-hrms-navy">Entitlement defaults</CardTitle>
            <div className="flex flex-wrap gap-2">
              {canUpdateDefaults && types.some((type) => type.isActive && !takenLeaveTypeIds.includes(type.id)) ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className={LEAVE_SECONDARY_BUTTON}
                  onClick={() => {
                    setDefaultSaveError(null)
                    setDefaultCreateOpen(true)
                  }}
                >
                  Add default
                </Button>
              ) : null}
              {canAddLeave ? (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    setAddLeaveSaveError(null)
                    setAddLeaveOpen(true)
                  }}
                >
                  Add leave
                </Button>
              ) : null}
            </div>
          </CardHeader>
          <CardContent className="min-w-0 overflow-x-auto p-0">
            <p className="px-5 pt-4 text-xs text-hrms-text-muted">
              Company defaults used when assigning leave entitlements. Editing here does not change existing employee
              balances. Use Add leave to create a leave type and default together.
            </p>
            {defaults.isFetching && !defaults.data ? (
              <div className="px-5">
                <LeaveInlineLoading label="Loading entitlement defaults…" />
              </div>
            ) : defaults.isError && !defaults.data ? (
              <LeaveErrorState
                message={getLeaveErrorMessage(defaults.error, 'Could not load entitlement defaults.')}
                onRetry={() => void defaults.refetch()}
              />
            ) : !defaults.data || defaults.data.length === 0 ? (
              <LeaveEmptyState message="No entitlement defaults are configured." />
            ) : (
              <table className="w-full text-left text-xs">
                <thead className={LEAVE_TABLE_THEAD}>
                  <tr>
                    {defaultHeaders.map((head) => (
                      <th key={head} className={TH}>
                        {head}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {defaults.data.map((item) => (
                    <tr key={item.id} className="border-b border-hrms-border/40">
                      <td className={TD}>
                        {item.leaveTypeName} ({item.leaveTypeCode})
                      </td>
                      <td className={`${TD} tabular-nums`}>{item.annualEntitlement}</td>
                      <td className={`${TD} tabular-nums`}>{item.monthlyAccrualAmount}</td>
                      <td className={TD}>{item.grantMode === 'MONTHLY_ACCRUAL' ? 'Monthly accrual' : 'Annual grant'}</td>
                      <td className={TD}>{item.isActive ? 'Active' : 'Inactive'}</td>
                      {canUpdateDefaults ? (
                        <td className={TD}>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className={cn(LEAVE_SECONDARY_BUTTON, 'h-8')}
                            onClick={() => {
                              setDefaultSaveError(null)
                              setDefaultEdit(item)
                            }}
                          >
                            Edit
                          </Button>
                        </td>
                      ) : null}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>
      ) : null}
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
      <ApiLeavePolicyDefaultDialog
        open={defaultCreateOpen}
        mode="create"
        initial={null}
        leaveTypes={types}
        takenLeaveTypeIds={takenLeaveTypeIds}
        saveError={defaultSaveError}
        loading={defaultBusy}
        onOpenChange={(open) => {
          if (!open) {
            setDefaultCreateOpen(false)
            setDefaultSaveError(null)
          }
        }}
        onSubmit={(payload) => void handleDefaultCreateSubmit(payload)}
      />
      <ApiEntitlementDefaultDialog
        open={defaultEdit != null}
        initial={defaultEdit}
        saveError={defaultSaveError}
        onOpenChange={(open) => {
          if (!open) {
            setDefaultEdit(null)
            setDefaultSaveError(null)
          }
        }}
        onSubmit={(payload) => void handleDefaultEditSubmit(payload)}
        loading={busy}
      />
      <ApiAddLeaveDialog
        open={addLeaveOpen}
        saveError={addLeaveSaveError}
        loading={addLeaveBusy}
        onOpenChange={(open) => {
          if (!open) {
            setAddLeaveOpen(false)
            setAddLeaveSaveError(null)
          }
        }}
        onSubmit={(payload) => void handleAddLeaveSubmit(payload)}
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
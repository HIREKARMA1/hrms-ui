/**
 * Server Leave Settings: leave type catalog CRUD (GET/POST/PATCH/DELETE
 * /leave-types), approval workflows, and company entitlement defaults
 * (GET/POST/PATCH /employee-leave-policies/defaults).
 */

import { useMemo, useState } from 'react'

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
import type { BackendLeavePolicyDefault, CreateLeaveTypeBody, UpdateLeaveTypeBody } from '../../api/leaveApi.types'
import type { LeaveTypeOption } from '../../api/leaveMappers'
import { useLeave } from '../../hooks/useLeave'
import { useLeavePermissions } from '../../hooks/useLeavePermissions'
import { useLeaveToast } from '../../hooks/useLeaveToast'
import { mergeActiveLeaveTypesWithDefaults } from '../../utils/mergeLeaveTypesWithEntitlementDefaults'
import { LeaveTabHeader } from '../LeaveTabHeader'
import { LeaveConfirmDialog } from '../shared/LeaveConfirmDialog'
import { LeaveServerNotice } from '../shared/LeaveServerNotice'
import { ApiAddLeaveDialog, type AddLeaveSubmitPayload } from './ApiAddLeaveDialog'
import { ApiLeaveTypeDialog, type ApiLeaveTypeDialogMode } from './ApiLeaveTypeDialog'
import type { LeaveTypeDialogSubmitPayload } from './leaveTypeDialog/useApiLeaveTypeDialogState'
import { ApprovalWorkflowsLiveTable } from './ApprovalWorkflowsLiveTable'
import { LeavePolicyDefaultsCard } from './LeavePolicyDefaultsCard'

export function ApiLeaveSettingsTab() {
  const { snapshot, reload } = useLeave()
  const { showToast } = useLeaveToast()
  const permissions = useLeavePermissions()
  const canManage = permissions.canUpdateLeaveTypes
  const canUpdateDefaults = permissions.canUpdatePolicyDefaults
  const canAddLeave = canManage && canUpdateDefaults
  const showEntitlements = permissions.canViewPolicyDefaults
  const defaultsQuery = useListLeavePolicyDefaultsQuery(undefined, { skip: !showEntitlements })
  const defaultsLoadError = showEntitlements && defaultsQuery.isError && !defaultsQuery.data
  const types = snapshot?.api?.leaveTypes ?? []

  const mergedRows = useMemo(
    () => mergeActiveLeaveTypesWithDefaults(types, defaultsQuery.data),
    [defaultsQuery.data, types],
  )

  const addButtonLabel = canAddLeave ? 'Add leave' : canManage ? 'Add leave type' : null

  async function refreshCatalog() {
    await Promise.allSettled([reload(), showEntitlements ? defaultsQuery.refetch() : Promise.resolve()])
  }

  const [createLeaveType] = useCreateLeaveTypeMutation()
  const [updateLeaveType] = useUpdateLeaveTypeMutation()
  const [deleteLeaveType] = useDeleteLeaveTypeMutation()
  const [upsertLeavePolicyDefault] = useUpsertLeavePolicyDefaultMutation()
  const [updateLeavePolicyDefault] = useUpdateLeavePolicyDefaultMutation()

  const [dialog, setDialog] = useState<{
    mode: ApiLeaveTypeDialogMode
    type: LeaveTypeOption | null
    entitlementDefault: BackendLeavePolicyDefault | null
  } | null>(null)
  const [addLeaveOpen, setAddLeaveOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<LeaveTypeOption | null>(null)
  const [busy, setBusy] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [addLeaveSaveError, setAddLeaveSaveError] = useState<string | null>(null)
  const [addLeaveBusy, setAddLeaveBusy] = useState(false)

  async function handleDialogSubmit(payload: LeaveTypeDialogSubmitPayload) {
    setBusy(true)
    setSaveError(null)
    try {
      if (payload.mode === 'create') {
        const created = await createLeaveType(payload.body as CreateLeaveTypeBody).unwrap()
        let entitlementSaved = false
        if (payload.entitlementBody && canUpdateDefaults) {
          try {
            await upsertLeavePolicyDefault({
              leaveTypeId: created.id,
              annualEntitlement: payload.entitlementBody.annualEntitlement,
              monthlyAccrualAmount: payload.entitlementBody.monthlyAccrualAmount,
              grantMode: payload.entitlementBody.grantMode,
              isActive: payload.entitlementBody.isActive,
            }).unwrap()
            entitlementSaved = true
          } catch {
            const defaultsResult = await defaultsQuery.refetch()
            const defaultRow = (defaultsResult.data ?? []).find((row) => row.leaveTypeId === created.id)
            if (defaultRow) {
              await updateLeavePolicyDefault({ id: defaultRow.id, body: payload.entitlementBody }).unwrap()
              entitlementSaved = true
            }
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
        } else if (payload.entitlementBody && canUpdateDefaults) {
          await upsertLeavePolicyDefault({
            leaveTypeId: payload.id,
            annualEntitlement: payload.entitlementBody.annualEntitlement,
            monthlyAccrualAmount: payload.entitlementBody.monthlyAccrualAmount,
            grantMode: payload.entitlementBody.grantMode,
            isActive: payload.entitlementBody.isActive,
          }).unwrap()
        }
        showToast(
          payload.entitlement || payload.entitlementBody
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

  function openAddLeaveDialog() {
    setAddLeaveSaveError(null)
    setAddLeaveOpen(true)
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
          'Leave type was created, but the entitlement default could not be saved. Edit the leave type to set company entitlement.',
        )
        setAddLeaveSaveError(message)
        showToast(message)
        await reload()
        await defaultsQuery.refetch()
        return
      }
      setAddLeaveOpen(false)
      showToast('Leave added with entitlement default.')
      await reload()
      await defaultsQuery.refetch()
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

  return (
    <div className="space-y-6">
      <LeaveTabHeader
        title="Leave settings"
        subtitle="Manage leave types, approval workflows, and leave policies on the server."
      />
      <LeaveServerNotice>
        Leave types, approval workflows, and leave policies are saved to the server. Holidays, team coverage and notice
        rules are not stored here yet.
      </LeaveServerNotice>
      <LeavePolicyDefaultsCard
        rows={mergedRows}
        showEntitlements={showEntitlements}
        canManage={canManage}
        isFetching={showEntitlements && defaultsQuery.isFetching}
        defaultsLoadError={defaultsLoadError}
        addButtonLabel={addButtonLabel}
        onAddClick={() => {
          if (canAddLeave) {
            openAddLeaveDialog()
            return
          }
          setSaveError(null)
          setDialog({ mode: 'create', type: null, entitlementDefault: null })
        }}
        onEditRow={(row) => {
          setSaveError(null)
          setDialog({ mode: 'edit', type: row.type, entitlementDefault: row.default })
        }}
        onDelete={(type) => setDeleteTarget(type)}
        onRetry={() => void defaultsQuery.refetch()}
        errorMessage={getLeaveErrorMessage(defaultsQuery.error, 'Could not load leave policies.')}
      />
      <ApprovalWorkflowsLiveTable leaveTypes={types} />
      <ApiLeaveTypeDialog
        open={dialog != null}
        mode={dialog?.mode ?? 'create'}
        initial={dialog?.type ?? null}
        entitlementDefault={dialog?.entitlementDefault ?? null}
        canEditEntitlement={canUpdateDefaults}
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
/**
 * Self-service ApplyLeaveDialog wiring (My Leave tab and employee dashboard).
 * Must render inside LeaveProvider, LeaveToastProvider, and LeaveViewerProvider.
 */
import { useMemo, useState } from 'react'

import { useGetLeaveBalanceQuery } from '../../api/leaveApi'
import { useLeaveApplyComposePreview } from '../../hooks/useLeaveApplyComposePreview'
import { availableByTypeCode, mapLeaveBalanceRows } from '../../api/leaveMappers'
import { useLeave } from '../../hooks/useLeave'
import { useLeaveToast } from '../../hooks/useLeaveToast'
import { useLeavePermissions } from '../../hooks/useLeavePermissions'
import { useEmployeeLeaveRequestsForValidation } from '../../hooks/useEmployeeLeaveRequestsForValidation'
import { useMyLeaveActions } from '../../hooks/useMyLeaveActions'
import { useLeaveViewer } from '../../hooks/useLeaveViewer'
import { isLinkedLeaveViewer, type LinkedLeaveViewer } from '../../types/viewer'
import { applyLeaveTypeOptionsFromBalance } from '../../utils/applyLeaveTypeOptionsFromBalance'
import { resolveMyLeaveEmployee } from '../../utils/leaveEmployeeFromViewer'
import { ApplyLeaveDialog, type ApplyLeaveSubmitInput } from '../applyLeave/ApplyLeaveDialog'

type MyLeaveApplyLeaveDialogHostProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Calendar year for balance rows (string, e.g. "2026"). */
  year: string
  onApplied?: () => void
}

export function MyLeaveApplyLeaveDialogHost(props: MyLeaveApplyLeaveDialogHostProps) {
  const { viewer } = useLeaveViewer()
  if (!isLinkedLeaveViewer(viewer)) {
    return null
  }
  return <MyLeaveApplyLeaveDialogHostInner {...props} viewer={viewer} />
}

function MyLeaveApplyLeaveDialogHostInner({
  open,
  onOpenChange,
  year,
  onApplied,
  viewer,
}: MyLeaveApplyLeaveDialogHostProps & { viewer: LinkedLeaveViewer }) {
  const { snapshot, reload } = useLeave()
  const { showToast } = useLeaveToast()
  const permissions = useLeavePermissions()
  const [saving, setSaving] = useState(false)

  const employee = snapshot ? resolveMyLeaveEmployee(snapshot.employees, viewer) : undefined
  const { handleApply } = useMyLeaveActions(snapshot, viewer, employee, reload)
  const api = snapshot?.api

  const serverBalance = useGetLeaveBalanceQuery(
    { employeeId: viewer.employeeId, year: Number(year) },
    { skip: !api || !open },
  )
  const composePreview = useLeaveApplyComposePreview(
    viewer.employeeId,
    !api || !open,
  )

  const serverRows = useMemo(
    () => (api && serverBalance.data ? mapLeaveBalanceRows(serverBalance.data, api.leaveTypes) : null),
    [api, serverBalance.data],
  )

  const applyBalanceTypeOptions = useMemo(() => {
    if (!api) return null
    if (!serverRows) return []
    return applyLeaveTypeOptionsFromBalance(serverRows) ?? []
  }, [api, serverRows])

  const applyExisting = useEmployeeLeaveRequestsForValidation(
    viewer.employeeId,
    Boolean(api),
    Boolean(api && open),
    snapshot?.requests ?? [],
  )

  const ready = permissions.canCreate && open && snapshot && employee
  if (!ready) {
    return null
  }

  const serverBalances = api ? (serverRows ? availableByTypeCode(serverRows) : null) : undefined

  async function submitApply(input: ApplyLeaveSubmitInput) {
    setSaving(true)
    const result = await handleApply(input)
    setSaving(false)
    showToast(result.ok ? 'Leave request submitted.' : result.message)
    if (result.ok) {
      onApplied?.()
    }
    return result.ok
  }

  return (
    <ApplyLeaveDialog
      open={open}
      onOpenChange={onOpenChange}
      employee={employee}
      settings={snapshot.settings}
      ledger={snapshot.ledger}
      existing={applyExisting}
      employees={snapshot.employees}
      saving={saving}
      serverBalances={serverBalances}
      balanceTypeOptions={applyBalanceTypeOptions}
      balanceTypesLoading={Boolean(api && open && serverBalance.isFetching && !serverRows)}
      composePreviewEnabled={composePreview.composePreviewEnabled}
      composePreview={composePreview.composePreview}
      composePreviewLoading={composePreview.composePreviewLoading}
      composePreviewError={composePreview.composePreviewError}
      onSubmit={submitApply}
      onWfhSubmitted={() => showToast('WFH request submitted for approval.')}
    />
  )
}
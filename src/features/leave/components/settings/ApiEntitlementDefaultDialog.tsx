/**
 * Edit company entitlement defaults (PATCH /employee-leave-policies/defaults/:id).
 * Changes apply to future assignments only — existing balances are unchanged.
 */

import { CalendarRange } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { cn } from '@/lib/utils'

import type {
  BackendGrantMode,
  BackendLeavePolicyDefault,
  UpdateLeavePolicyDefaultBody,
} from '../../api/leaveApi.types'
import {
  entitlementFormFromDefault,
  validateEntitlementDefaultForm,
} from '../../utils/validateEntitlementDefaultForm'
import { LeaveDialogField } from '../shared/LeaveDialogField'
import { LEAVE_DIALOG_INPUT, LEAVE_DIALOG_SELECT } from '../shared/leaveUi'
import {
  LeaveDialogBody,
  LeaveDialogCloseButton,
  LeaveDialogContent,
  LeaveDialogFooter,
  LeaveDialogFooterActions,
  LeaveDialogHeader,
  LeaveDialogRoot,
} from '../shared/LeaveDialog'

type ApiEntitlementDefaultDialogProps = {
  open: boolean
  initial: BackendLeavePolicyDefault | null
  saveError?: string | null
  onOpenChange: (open: boolean) => void
  onSubmit: (payload: { id: string; body: UpdateLeavePolicyDefaultBody }) => void
  loading?: boolean
}

export function ApiEntitlementDefaultDialog({
  open,
  initial,
  saveError,
  onOpenChange,
  onSubmit,
  loading,
}: ApiEntitlementDefaultDialogProps) {
  const [grantMode, setGrantMode] = useState<BackendGrantMode>('MONTHLY_ACCRUAL')
  const [annualEntitlement, setAnnualEntitlement] = useState('')
  const [monthlyAccrualAmount, setMonthlyAccrualAmount] = useState('')
  const [isActive, setIsActive] = useState(true)
  const [touched, setTouched] = useState(false)

  useEffect(() => {
    if (!open || !initial) return
    const next = entitlementFormFromDefault(initial)
    setGrantMode(next.grantMode)
    setAnnualEntitlement(next.annualEntitlement)
    setMonthlyAccrualAmount(next.monthlyAccrualAmount)
    setIsActive(next.isActive)
    setTouched(false)
  }, [open, initial])

  const validation = useMemo(
    () =>
      validateEntitlementDefaultForm({
        grantMode,
        annualEntitlement,
        monthlyAccrualAmount,
        isActive,
      }),
    [annualEntitlement, monthlyAccrualAmount, grantMode, isActive],
  )

  function handleSubmit() {
    setTouched(true)
    if (!initial || !validation.ok) return
    onSubmit({ id: initial.id, body: validation.body })
  }

  const leaveLabel = initial
    ? `${initial.leaveTypeName} (${initial.leaveTypeCode})`
    : 'Leave type'

  return (
    <LeaveDialogRoot open={open} onOpenChange={onOpenChange}>
      <LeaveDialogContent size="sm">
        <LeaveDialogHeader
          title="Edit entitlement default"
          subtitle={`${leaveLabel}. Applies to new assignments only — existing employee balances stay unchanged.`}
          icon={CalendarRange}
        />
        <LeaveDialogBody className="space-y-3">
          {saveError ? (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950" role="alert">
              {saveError}
            </p>
          ) : null}

          <LeaveDialogField label="Annual entitlement (days)" htmlFor="entitlement-default-annual" required>
            <input
              id="entitlement-default-annual"
              className={cn(LEAVE_DIALOG_INPUT)}
              inputMode="decimal"
              value={annualEntitlement}
              disabled={loading}
              onChange={(event) => setAnnualEntitlement(event.target.value)}
            />
          </LeaveDialogField>

          <LeaveDialogField label="Monthly accrual (days)" htmlFor="entitlement-default-monthly" required>
            <input
              id="entitlement-default-monthly"
              className={cn(LEAVE_DIALOG_INPUT)}
              inputMode="decimal"
              value={monthlyAccrualAmount}
              disabled={loading}
              onChange={(event) => setMonthlyAccrualAmount(event.target.value)}
            />
          </LeaveDialogField>

          <LeaveDialogField label="Grant mode" htmlFor="entitlement-default-grant" required>
            <select
              id="entitlement-default-grant"
              className={cn(LEAVE_DIALOG_SELECT)}
              value={grantMode}
              disabled={loading}
              onChange={(event) => setGrantMode(event.target.value as BackendGrantMode)}
            >
              <option value="MONTHLY_ACCRUAL">Monthly accrual</option>
              <option value="ANNUAL_GRANT">Annual grant</option>
            </select>
          </LeaveDialogField>

          <LeaveDialogField label="Status" htmlFor="entitlement-default-status" required>
            <select
              id="entitlement-default-status"
              className={cn(LEAVE_DIALOG_SELECT)}
              value={isActive ? 'active' : 'inactive'}
              disabled={loading}
              onChange={(event) => setIsActive(event.target.value === 'active')}
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </LeaveDialogField>

          {touched && !validation.ok ? (
            <p className="text-xs text-hrms-danger" role="alert">
              {validation.error}
            </p>
          ) : null}
        </LeaveDialogBody>
        <LeaveDialogFooter>
          <LeaveDialogFooterActions
            primaryLabel="Save changes"
            loading={loading}
            primaryDisabled={!initial}
            onPrimary={handleSubmit}
          />
        </LeaveDialogFooter>
        <LeaveDialogCloseButton />
      </LeaveDialogContent>
    </LeaveDialogRoot>
  )
}

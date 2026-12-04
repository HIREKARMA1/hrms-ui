/**
 * Create or edit company entitlement defaults (POST/PATCH
 * /employee-leave-policies/defaults).
 */

import { CalendarDays } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { cn } from '@/lib/utils'

import type { BackendGrantMode, BackendLeavePolicyDefault } from '../../api/leaveApi.types'
import type { LeaveTypeOption } from '../../api/leaveMappers'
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

export type ApiLeavePolicyDefaultDialogMode = 'create' | 'edit'

export type LeavePolicyDefaultDialogSubmit = {
  mode: ApiLeavePolicyDefaultDialogMode
  id?: string
  body: {
    leaveTypeId?: string
    annualEntitlement: number
    monthlyAccrualAmount: number
    grantMode: BackendGrantMode
    isActive: boolean
  }
}

type Props = {
  open: boolean
  mode: ApiLeavePolicyDefaultDialogMode
  initial: BackendLeavePolicyDefault | null
  leaveTypes: LeaveTypeOption[]
  /** Leave type ids that already have a default (exclude from create picker). */
  takenLeaveTypeIds: string[]
  saveError?: string | null
  loading?: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (payload: LeavePolicyDefaultDialogSubmit) => void
}

function parseNonNegative(value: string): number | null {
  const trimmed = value.trim()
  if (!trimmed) return null
  const n = Number(trimmed)
  if (!Number.isFinite(n) || n < 0) return null
  return n
}

export function ApiLeavePolicyDefaultDialog({
  open,
  mode,
  initial,
  leaveTypes,
  takenLeaveTypeIds,
  saveError,
  loading,
  onOpenChange,
  onSubmit,
}: Props) {
  const availableTypes = useMemo(() => {
    const taken = new Set(takenLeaveTypeIds)
    return leaveTypes.filter((type) => type.isActive && (mode === 'edit' || !taken.has(type.id)))
  }, [leaveTypes, mode, takenLeaveTypeIds])

  const [leaveTypeId, setLeaveTypeId] = useState('')
  const [annualEntitlement, setAnnualEntitlement] = useState('12')
  const [monthlyAccrualAmount, setMonthlyAccrualAmount] = useState('1')
  const [grantMode, setGrantMode] = useState<BackendGrantMode>('MONTHLY_ACCRUAL')
  const [isActive, setIsActive] = useState(true)
  const [touched, setTouched] = useState(false)

  useEffect(() => {
    if (!open) return
    if (mode === 'edit' && initial) {
      setLeaveTypeId(initial.leaveTypeId)
      setAnnualEntitlement(String(initial.annualEntitlement))
      setMonthlyAccrualAmount(String(initial.monthlyAccrualAmount))
      setGrantMode(initial.grantMode)
      setIsActive(initial.isActive)
    } else {
      setLeaveTypeId(availableTypes[0]?.id ?? '')
      setAnnualEntitlement('12')
      setMonthlyAccrualAmount('1')
      setGrantMode('MONTHLY_ACCRUAL')
      setIsActive(true)
    }
    setTouched(false)
  }, [open, mode, initial, availableTypes])

  const annual = parseNonNegative(annualEntitlement)
  const monthly = parseNonNegative(monthlyAccrualAmount)
  const leaveTypeMissing = mode === 'create' && !leaveTypeId
  const annualInvalid = annual === null || annual > 365
  const monthlyInvalid = monthly === null || monthly > 31
  const noTypes = mode === 'create' && availableTypes.length === 0
  const canSave = !leaveTypeMissing && !annualInvalid && !monthlyInvalid && !noTypes

  function handleSubmit() {
    setTouched(true)
    if (!canSave || annual === null || monthly === null) return
    onSubmit({
      mode,
      id: initial?.id,
      body: {
        ...(mode === 'create' ? { leaveTypeId } : {}),
        annualEntitlement: annual,
        monthlyAccrualAmount: monthly,
        grantMode,
        isActive,
      },
    })
  }

  return (
    <LeaveDialogRoot open={open} onOpenChange={onOpenChange}>
      <LeaveDialogContent size="sm">
        <LeaveDialogCloseButton />
        <LeaveDialogHeader
          title={mode === 'create' ? 'Add entitlement default' : 'Edit entitlement default'}
          subtitle="Company defaults used when assigning leave entitlements to employees."
          icon={CalendarDays}
        />
        <LeaveDialogBody className="space-y-3">
          {saveError ? (
            <p className="rounded-lg border border-hrms-danger/20 bg-hrms-danger/5 px-3 py-2 text-xs text-hrms-danger" role="alert">
              {saveError}
            </p>
          ) : null}
          {noTypes ? (
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-950" role="alert">
              Every active leave type already has an entitlement default. Create a new leave type first, or edit an
              existing default.
            </p>
          ) : null}
          <LeaveDialogField label="Leave type" htmlFor="policy-default-type">
            {mode === 'edit' && initial ? (
              <p id="policy-default-type" className="text-sm font-medium text-hrms-navy">
                {initial.leaveTypeName} ({initial.leaveTypeCode})
              </p>
            ) : (
              <select
                id="policy-default-type"
                className={cn(LEAVE_DIALOG_SELECT)}
                value={leaveTypeId}
                onChange={(event) => setLeaveTypeId(event.target.value)}
                disabled={loading || availableTypes.length === 0}
              >
                {availableTypes.map((type) => (
                  <option key={type.id} value={type.id}>
                    {type.name} ({type.code})
                  </option>
                ))}
              </select>
            )}
          </LeaveDialogField>
          <LeaveDialogField label="Grant mode" htmlFor="policy-default-grant">
            <select
              id="policy-default-grant"
              className={cn(LEAVE_DIALOG_SELECT)}
              value={grantMode}
              onChange={(event) => setGrantMode(event.target.value as BackendGrantMode)}
              disabled={loading}
            >
              <option value="MONTHLY_ACCRUAL">Monthly accrual</option>
              <option value="ANNUAL_GRANT">Annual grant</option>
            </select>
          </LeaveDialogField>
          <LeaveDialogField label="Annual entitlement (days)" htmlFor="policy-default-annual">
            <input
              id="policy-default-annual"
              className={cn(LEAVE_DIALOG_INPUT)}
              inputMode="decimal"
              value={annualEntitlement}
              onChange={(event) => setAnnualEntitlement(event.target.value)}
              disabled={loading}
            />
          </LeaveDialogField>
          <LeaveDialogField label="Monthly accrual (days)" htmlFor="policy-default-monthly">
            <input
              id="policy-default-monthly"
              className={cn(LEAVE_DIALOG_INPUT)}
              inputMode="decimal"
              value={monthlyAccrualAmount}
              onChange={(event) => setMonthlyAccrualAmount(event.target.value)}
              disabled={loading}
            />
          </LeaveDialogField>
          <label className="flex cursor-pointer items-start gap-2 text-sm text-hrms-text-secondary">
            <input
              type="checkbox"
              className="mt-1"
              checked={isActive}
              onChange={(event) => setIsActive(event.target.checked)}
              disabled={loading}
            />
            Active (used when assigning company defaults)
          </label>
          {touched && (leaveTypeMissing || annualInvalid || monthlyInvalid) ? (
            <p className="text-xs text-hrms-danger" role="alert">
              {leaveTypeMissing
                ? 'Select a leave type.'
                : annualInvalid
                  ? 'Annual entitlement must be between 0 and 365.'
                  : 'Monthly accrual must be between 0 and 31.'}
            </p>
          ) : null}
        </LeaveDialogBody>
        <LeaveDialogFooter>
          <LeaveDialogFooterActions
            primaryLabel={mode === 'create' ? 'Add default' : 'Save changes'}
            loading={loading}
            primaryDisabled={!canSave}
            onPrimary={handleSubmit}
          />
        </LeaveDialogFooter>
      </LeaveDialogContent>
    </LeaveDialogRoot>
  )
}

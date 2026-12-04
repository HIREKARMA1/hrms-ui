/**
 * Create a leave type and its company entitlement default in one step.
 */

import { Tags } from 'lucide-react'
import { useEffect, useState } from 'react'

import { cn } from '@/lib/utils'

import type { BackendGrantMode, CreateLeaveTypeBody } from '../../api/leaveApi.types'
import { buildLeaveTypeCreateBody, maxDaysFieldError, parseLeaveTypeMaxDays } from '../../utils/buildLeaveTypeApiBody'
import { LeaveDialogField } from '../shared/LeaveDialogField'
import { LEAVE_DIALOG_INPUT, LEAVE_DIALOG_SELECT, LEAVE_DIALOG_TEXTAREA } from '../shared/leaveUi'
import {
  LeaveDialogBody,
  LeaveDialogCloseButton,
  LeaveDialogContent,
  LeaveDialogFooter,
  LeaveDialogFooterActions,
  LeaveDialogHeader,
  LeaveDialogRoot,
} from '../shared/LeaveDialog'
import {
  EMPTY_LEAVE_TYPE_FORM,
  LEAVE_TYPE_CODE_MAX_LEN,
  leaveTypeCodeError,
  normalizeLeaveTypeCode,
  type LeaveTypeFormState,
} from './leaveTypeDialog/leaveTypeDialogForm'

export type AddLeaveSubmitPayload = {
  leaveType: CreateLeaveTypeBody
  entitlement: {
    annualEntitlement: number
    monthlyAccrualAmount: number
    grantMode: BackendGrantMode
    isActive: boolean
  }
}

type Props = {
  open: boolean
  saveError?: string | null
  loading?: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (payload: AddLeaveSubmitPayload) => void
}

function parseNonNegative(value: string): number | null {
  const trimmed = value.trim()
  if (!trimmed) return null
  const n = Number(trimmed)
  if (!Number.isFinite(n) || n < 0) return null
  return n
}

export function ApiAddLeaveDialog({ open, saveError, loading, onOpenChange, onSubmit }: Props) {
  const [form, setForm] = useState<LeaveTypeFormState>(EMPTY_LEAVE_TYPE_FORM)
  const [annualEntitlement, setAnnualEntitlement] = useState('12')
  const [monthlyAccrualAmount, setMonthlyAccrualAmount] = useState('1')
  const [grantMode, setGrantMode] = useState<BackendGrantMode>('MONTHLY_ACCRUAL')
  const [defaultActive, setDefaultActive] = useState(true)
  const [touched, setTouched] = useState({ code: false, name: false, annual: false, monthly: false, max: false })

  useEffect(() => {
    if (!open) return
    setForm(EMPTY_LEAVE_TYPE_FORM)
    setAnnualEntitlement('12')
    setMonthlyAccrualAmount('1')
    setGrantMode('MONTHLY_ACCRUAL')
    setDefaultActive(true)
    setTouched({ code: false, name: false, annual: false, monthly: false, max: false })
  }, [open])

  const codeErr = leaveTypeCodeError(form.code, 'create')
  const nameErr = form.name.trim() ? null : 'Name is required.'
  const maxParsed = parseLeaveTypeMaxDays(form.maxAllowedDays)
  const maxError = maxDaysFieldError(maxParsed)
  const annual = parseNonNegative(annualEntitlement)
  const monthly = parseNonNegative(monthlyAccrualAmount)
  const annualInvalid = annual === null || annual > 365
  const monthlyInvalid = monthly === null || monthly > 31
  const leaveTypeBody = buildLeaveTypeCreateBody(form)
  const canSave = leaveTypeBody != null && !annualInvalid && !monthlyInvalid

  function patch(next: Partial<LeaveTypeFormState>) {
    setForm((prev) => ({ ...prev, ...next }))
  }

  function handleSubmit() {
    setTouched({ code: true, name: true, annual: true, monthly: true, max: true })
    if (!leaveTypeBody || annual === null || monthly === null || annualInvalid || monthlyInvalid) return
    onSubmit({
      leaveType: leaveTypeBody,
      entitlement: {
        annualEntitlement: annual,
        monthlyAccrualAmount: monthly,
        grantMode,
        isActive: defaultActive,
      },
    })
  }

  return (
    <LeaveDialogRoot open={open} onOpenChange={onOpenChange}>
      <LeaveDialogContent size="md" className="shadow-xl">
        <LeaveDialogCloseButton />
        <LeaveDialogHeader
          title="Add leave"
          subtitle="Creates a leave type and its company entitlement default so you can assign it to employees."
          icon={Tags}
        />
        <LeaveDialogBody className="space-y-5">
          {saveError ? (
            <p className="rounded-lg border border-hrms-danger/20 bg-hrms-danger/5 px-3 py-2 text-xs text-hrms-danger" role="alert">
              {saveError}
            </p>
          ) : null}

          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-hrms-text-muted">Leave type</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <LeaveDialogField label="Code" htmlFor="add-leave-code" required error={codeErr ?? undefined} touched={touched.code}>
                <input
                  id="add-leave-code"
                  className={cn(LEAVE_DIALOG_INPUT, 'font-mono tracking-wide')}
                  value={form.code}
                  disabled={loading}
                  onChange={(e) => patch({ code: normalizeLeaveTypeCode(e.target.value) })}
                  onBlur={() => setTouched((prev) => ({ ...prev, code: true }))}
                  placeholder="e.g. CL"
                  autoComplete="off"
                  maxLength={LEAVE_TYPE_CODE_MAX_LEN}
                  spellCheck={false}
                />
              </LeaveDialogField>
              <LeaveDialogField label="Name" htmlFor="add-leave-name" required error={nameErr ?? undefined} touched={touched.name}>
                <input
                  id="add-leave-name"
                  className={cn(LEAVE_DIALOG_INPUT)}
                  value={form.name}
                  disabled={loading}
                  onChange={(e) => patch({ name: e.target.value })}
                  onBlur={() => setTouched((prev) => ({ ...prev, name: true }))}
                  placeholder="e.g. Casual Leave"
                />
              </LeaveDialogField>
            </div>
            <LeaveDialogField label="Description" htmlFor="add-leave-desc">
              <textarea
                id="add-leave-desc"
                rows={2}
                className={cn(LEAVE_DIALOG_TEXTAREA, 'resize-y')}
                value={form.description}
                disabled={loading}
                onChange={(e) => patch({ description: e.target.value })}
                placeholder="Optional notes for HR"
              />
            </LeaveDialogField>
            <div className="flex flex-wrap gap-4">
              <label className="flex cursor-pointer items-center gap-2 text-sm text-hrms-text-secondary">
                <input
                  type="checkbox"
                  checked={form.isPaid}
                  disabled={loading}
                  onChange={(e) => patch({ isPaid: e.target.checked })}
                />
                Paid leave
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-sm text-hrms-text-secondary">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  disabled={loading}
                  onChange={(e) => patch({ isActive: e.target.checked })}
                />
                Leave type active
              </label>
            </div>
            {touched.max && maxError ? (
              <p className="text-xs text-hrms-danger" role="alert">
                {maxError}
              </p>
            ) : null}
          </div>

          <div className="space-y-3 border-t border-hrms-border pt-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-hrms-text-muted">Entitlement default</p>
            <LeaveDialogField label="Grant mode" htmlFor="add-leave-grant">
              <select
                id="add-leave-grant"
                className={cn(LEAVE_DIALOG_SELECT)}
                value={grantMode}
                onChange={(e) => setGrantMode(e.target.value as BackendGrantMode)}
                disabled={loading}
              >
                <option value="MONTHLY_ACCRUAL">Monthly accrual</option>
                <option value="ANNUAL_GRANT">Annual grant</option>
              </select>
            </LeaveDialogField>
            <div className="grid gap-3 sm:grid-cols-2">
              <LeaveDialogField label="Annual entitlement (days)" htmlFor="add-leave-annual">
                <input
                  id="add-leave-annual"
                  className={cn(LEAVE_DIALOG_INPUT)}
                  inputMode="decimal"
                  value={annualEntitlement}
                  disabled={loading}
                  onChange={(e) => setAnnualEntitlement(e.target.value)}
                  onBlur={() => setTouched((prev) => ({ ...prev, annual: true }))}
                />
              </LeaveDialogField>
              <LeaveDialogField label="Monthly accrual (days)" htmlFor="add-leave-monthly">
                <input
                  id="add-leave-monthly"
                  className={cn(LEAVE_DIALOG_INPUT)}
                  inputMode="decimal"
                  value={monthlyAccrualAmount}
                  disabled={loading}
                  onChange={(e) => setMonthlyAccrualAmount(e.target.value)}
                  onBlur={() => setTouched((prev) => ({ ...prev, monthly: true }))}
                />
              </LeaveDialogField>
            </div>
            <label className="flex cursor-pointer items-start gap-2 text-sm text-hrms-text-secondary">
              <input
                type="checkbox"
                className="mt-1"
                checked={defaultActive}
                disabled={loading}
                onChange={(e) => setDefaultActive(e.target.checked)}
              />
              Active (included when assigning company defaults to employees)
            </label>
            {touched.annual && annualInvalid ? (
              <p className="text-xs text-hrms-danger" role="alert">
                Annual entitlement must be between 0 and 365.
              </p>
            ) : null}
            {touched.monthly && monthlyInvalid ? (
              <p className="text-xs text-hrms-danger" role="alert">
                Monthly accrual must be between 0 and 31.
              </p>
            ) : null}
          </div>
        </LeaveDialogBody>
        <LeaveDialogFooter>
          <LeaveDialogFooterActions
            primaryLabel="Add leave"
            loading={loading}
            primaryDisabled={!canSave}
            onPrimary={handleSubmit}
          />
        </LeaveDialogFooter>
      </LeaveDialogContent>
    </LeaveDialogRoot>
  )
}

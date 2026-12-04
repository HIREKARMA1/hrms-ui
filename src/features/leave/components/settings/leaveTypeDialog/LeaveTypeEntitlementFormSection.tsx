import { cn } from '@/lib/utils'

import type { BackendGrantMode } from '../../../api/leaveApi.types'
import type { EntitlementDefaultFormState } from '../../../utils/validateEntitlementDefaultForm'
import { LeaveDialogField } from '../../shared/LeaveDialogField'
import { LEAVE_DIALOG_INPUT, LEAVE_DIALOG_SELECT } from '../../shared/leaveUi'
import { LeaveTypeFormSection } from './LeaveTypeDialogUi'

type Props = {
  form: EntitlementDefaultFormState
  loading?: boolean
  error?: string | null
  touched?: boolean
  serverDefaultMissing?: boolean
  onChange: (patch: Partial<EntitlementDefaultFormState>) => void
}

export function LeaveTypeEntitlementFormSection({
  form,
  loading,
  error,
  touched,
  serverDefaultMissing,
  onChange,
}: Props) {
  return (
    <LeaveTypeFormSection title="Company entitlement">
      <p className="text-xs leading-relaxed text-hrms-text-secondary">
        Used when assigning entitlements with “use company defaults”. Changes apply to new assignments only — existing
        employee balances stay unchanged.
      </p>
      {serverDefaultMissing ? (
        <p className="rounded-xl border border-amber-200/80 bg-amber-50/90 px-4 py-3 text-xs leading-relaxed text-amber-950">
          No company default row exists on the server for this type yet. For new types, the server usually creates one
          when the catalog entry is saved; if not, values here will not apply until an admin seeds a default. “Use
          company defaults” on assign will fail until a default is stored.
        </p>
      ) : null}
      <LeaveDialogField label="Annual entitlement (days)" htmlFor="lt-entitlement-annual" required>
        <input
          id="lt-entitlement-annual"
          className={cn(LEAVE_DIALOG_INPUT)}
          inputMode="decimal"
          value={form.annualEntitlement}
          disabled={loading}
          onChange={(event) => onChange({ annualEntitlement: event.target.value })}
        />
      </LeaveDialogField>
      <LeaveDialogField label="Monthly accrual (days)" htmlFor="lt-entitlement-monthly" required>
        <input
          id="lt-entitlement-monthly"
          className={cn(LEAVE_DIALOG_INPUT)}
          inputMode="decimal"
          value={form.monthlyAccrualAmount}
          disabled={loading}
          onChange={(event) => onChange({ monthlyAccrualAmount: event.target.value })}
        />
      </LeaveDialogField>
      <LeaveDialogField label="Grant mode" htmlFor="lt-entitlement-grant" required>
        <select
          id="lt-entitlement-grant"
          className={cn(LEAVE_DIALOG_SELECT)}
          value={form.grantMode}
          disabled={loading}
          onChange={(event) => onChange({ grantMode: event.target.value as BackendGrantMode })}
        >
          <option value="MONTHLY_ACCRUAL">Monthly accrual</option>
          <option value="ANNUAL_GRANT">Annual grant</option>
        </select>
      </LeaveDialogField>
      <LeaveDialogField label="Default status" htmlFor="lt-entitlement-status" required>
        <select
          id="lt-entitlement-status"
          className={cn(LEAVE_DIALOG_SELECT)}
          value={form.isActive ? 'active' : 'inactive'}
          disabled={loading}
          onChange={(event) => onChange({ isActive: event.target.value === 'active' })}
        >
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </LeaveDialogField>
      {touched && error ? (
        <p className="text-xs text-hrms-danger" role="alert">
          {error}
        </p>
      ) : null}
    </LeaveTypeFormSection>
  )
}

export function LeaveTypeEntitlementMissingNotice() {
  return (
    <LeaveTypeFormSection title="Company entitlement">
      <p className="rounded-xl border border-hrms-border bg-hrms-muted-bg/50 px-4 py-3 text-xs leading-relaxed text-hrms-text-secondary">
        No company default exists for this leave type on the server. Assign entitlements manually per employee, or ask an
        admin to seed a default. “Use company defaults” will fail until a default is configured.
      </p>
    </LeaveTypeFormSection>
  )
}
import type { ReactNode } from 'react'

import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

import { EMPLOYEE_DOCUMENT_FIELDS, type BackendUserRole } from '../api/employeeApi.types'
import type { EmployeeCreateExtras } from '../api/employeeMappers'
import { looksLikePunchUserId } from '../utils/employeeBiometricDeviceUx'
import { BiometricDeviceSelect } from './BiometricDeviceSelect'

const DEFAULT_ROLE_OPTIONS: Array<{ value: BackendUserRole; label: string }> = [
  { value: 'EMPLOYEE', label: 'Employee' },
  { value: 'MANAGER', label: 'Manager' },
  { value: 'HR_ADMIN', label: 'HR Admin' },
  { value: 'SUPER_ADMIN', label: 'Super Admin' },
]

const DOCUMENT_ACCEPT = '.pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp'

function Field({
  label,
  required = false,
  hint,
  warning,
  children,
}: {
  label: string
  required?: boolean
  hint?: string
  warning?: string | null
  children: ReactNode
}) {
  return (
    <div className="space-y-2">
      <Label>
        {label}
        {required ? <span className="text-rose-600"> *</span> : null}
      </Label>
      {children}
      {hint ? <p className="text-xs text-text-secondary">{hint}</p> : null}
      {warning ? (
        <p className="text-xs text-amber-800" role="status">
          {warning}
        </p>
      ) : null}
    </div>
  )
}

/**
 * Create-only fields required by POST /employees that the shared profile
 * form does not have (KYC, bank, device link, login role, documents).
 * Values are sent once and are not shown again on the profile.
 */
export function EmployeeServerDetailsSection({
  value,
  onChange,
  disabled = false,
  roleOptions = DEFAULT_ROLE_OPTIONS,
}: {
  value: EmployeeCreateExtras
  onChange: (next: EmployeeCreateExtras) => void
  disabled?: boolean
  roleOptions?: Array<{ value: BackendUserRole; label: string }>
}) {
  const set = <K extends keyof EmployeeCreateExtras>(key: K, next: EmployeeCreateExtras[K]) =>
    onChange({ ...value, [key]: next })
  const setBank = (key: keyof EmployeeCreateExtras['bankDetail'], next: string) =>
    onChange({ ...value, bankDetail: { ...value.bankDetail, [key]: next } })

  const deviceCodeWarning = looksLikePunchUserId(value.deviceId)
    ? 'This value looks like an employee punch ID, not a device code.'
    : null

  return (
    <div className="space-y-8">
      <section className="space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-navy">Login, KYC and device</h3>
          <p className="text-xs text-text-secondary">
            Required fields are marked with *. Aadhaar, PAN and bank details are stored securely and
            are not shown on the profile afterwards.
          </p>
        </div>
        <div
          className="rounded-xl border border-sky-200 bg-sky-50/80 px-3 py-2.5 text-xs text-sky-950"
          role="note"
        >
          <p className="font-medium">Two different values for biometric attendance</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-4">
            <li>
              <strong>Biometric device code</strong> — the machine already registered in HRMS (e.g.
              TW1KDW0010250461).
            </li>
            <li>
              <strong>Employee ID on device</strong> — this person&apos;s punch UserID on that machine
              (e.g. 45, 61). Optional at onboarding.
            </li>
          </ul>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Login role" required>
            <Select
              value={value.role}
              onValueChange={(v) => set('role', v as BackendUserRole)}
              disabled={disabled}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {roleOptions.map((role) => (
                  <SelectItem key={role.value} value={role.value}>
                    {role.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Aadhaar number" required>
            <Input
              value={value.aadhaar}
              inputMode="numeric"
              maxLength={12}
              autoComplete="off"
              placeholder="12 digits"
              disabled={disabled}
              onChange={(e) => set('aadhaar', e.target.value.replace(/\D/g, ''))}
            />
          </Field>
          <Field label="PAN" required>
            <Input
              value={value.pan}
              maxLength={10}
              autoComplete="off"
              placeholder="ABCDE1234F"
              disabled={disabled}
              onChange={(e) => set('pan', e.target.value.toUpperCase())}
            />
          </Field>
          <Field label="UAN">
            <Input
              value={value.uanNumber}
              autoComplete="off"
              disabled={disabled}
              onChange={(e) => set('uanNumber', e.target.value)}
            />
          </Field>
          <Field
            label="Pick registered device"
            required
            hint="Recommended — selects an onboarded biometric device code."
          >
            <BiometricDeviceSelect
              value={value.deviceId}
              disabled={disabled}
              onChange={(deviceCode) => set('deviceId', deviceCode)}
            />
          </Field>
          <Field
            label="Biometric device code"
            required
            hint="Sent to the server as deviceId. Must match a device registered in Attendance settings."
            warning={deviceCodeWarning}
          >
            <Input
              value={value.deviceId}
              autoComplete="off"
              placeholder="e.g. TW1KDW0010250461"
              disabled={disabled}
              onChange={(e) => set('deviceId', e.target.value.trim())}
            />
          </Field>
          <Field
            label="Employee ID on device"
            hint="TimeWatch punch UserID for this employee on the device (optional; can be set later on the profile)."
          >
            <Input
              value={value.deviceUserId}
              autoComplete="off"
              placeholder="e.g. 61"
              disabled={disabled}
              onChange={(e) => set('deviceUserId', e.target.value)}
            />
          </Field>
        </div>
      </section>

      <section className="space-y-4">
        <h3 className="text-sm font-semibold text-navy">Bank details</h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Account holder name" required>
            <Input
              value={value.bankDetail.accountHolderName}
              autoComplete="off"
              disabled={disabled}
              onChange={(e) => setBank('accountHolderName', e.target.value)}
            />
          </Field>
          <Field label="Account number" required>
            <Input
              value={value.bankDetail.accountNumber}
              autoComplete="off"
              inputMode="numeric"
              disabled={disabled}
              onChange={(e) => setBank('accountNumber', e.target.value.replace(/\D/g, ''))}
            />
          </Field>
          <Field label="IFSC" required>
            <Input
              value={value.bankDetail.ifsc}
              autoComplete="off"
              maxLength={11}
              placeholder="SBIN0001234"
              disabled={disabled}
              onChange={(e) => setBank('ifsc', e.target.value.toUpperCase())}
            />
          </Field>
          <Field label="Bank name" required>
            <Input
              value={value.bankDetail.bankName}
              autoComplete="off"
              disabled={disabled}
              onChange={(e) => setBank('bankName', e.target.value)}
            />
          </Field>
          <Field label="Branch">
            <Input
              value={value.bankDetail.branch}
              autoComplete="off"
              disabled={disabled}
              onChange={(e) => setBank('branch', e.target.value)}
            />
          </Field>
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-navy">Optional documents</h3>
          <p className="text-xs text-text-secondary">PDF, JPEG, PNG or WebP.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {EMPLOYEE_DOCUMENT_FIELDS.map(({ field, label }) => (
            <Field key={field} label={label}>
              <Input
                type="file"
                accept={DOCUMENT_ACCEPT}
                disabled={disabled}
                onChange={(e) => {
                  const file = e.target.files?.[0] ?? null
                  onChange({ ...value, documents: { ...value.documents, [field]: file } })
                }}
              />
            </Field>
          ))}
        </div>
      </section>
    </div>
  )
}
import { useMemo, useState } from 'react'
import { Check } from 'lucide-react'

import { useBiometricDeviceList } from '@/features/biometric/hooks/useBiometricDevices'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import {
  CREATE_ONBOARDING_EMPLOYMENT_STATUSES,
  type EmployeeCreateExtras,
} from '../../api/employeeMappers'
import type { EmployeeProfileFormState } from '../../types/employeeProfile.types'
import { EmployeeProfileForm } from '../EmployeeProfileForm'
import { EmployeeServerDetailsSection } from '../EmployeeServerDetailsSection'
import { useEmployeeRegistrationRoleOptions } from '../../hooks/useEmployeeRegistrationRoleOptions'
import {
  EMPLOYEE_REGISTRATION_STEPS,
  type EmployeeRegistrationStepId,
  allRegistrationErrors,
  canAdvanceRegistrationStep,
  registrationStepErrors,
} from '../../utils/employeeRegistrationSteps'
import type { EmployeeCreateSaveError } from '../../utils/employeeCreateSaveErrors'
import { EmployeeRegistrationReview } from './EmployeeRegistrationReview'
import { EmployeeRegistrationSaveErrorPanel } from './EmployeeRegistrationSaveErrorPanel'

type DepartmentOption = { id: string; name: string }

type EmployeeRegistrationWizardProps = {
  form: EmployeeProfileFormState
  onFormChange: (next: EmployeeProfileFormState) => void
  extras: EmployeeCreateExtras
  onExtrasChange: (next: EmployeeCreateExtras) => void
  departmentOptions: DepartmentOption[]
  departmentsLoading: boolean
  departmentsError?: string
  disabled?: boolean
  canSave: boolean
  saving?: boolean
  onSave: () => void
  onCancel: () => void
  saveError?: EmployeeCreateSaveError | null
  onDismissSaveError?: () => void
  attendanceSettingsPath: string
}

function stepToFormStep(id: EmployeeRegistrationStepId): 1 | 2 | 3 | undefined {
  if (id === 'identity') return 1
  if (id === 'employment') return 2
  if (id === 'address') return 3
  return undefined
}

export function EmployeeRegistrationWizard({
  form,
  onFormChange,
  extras,
  onExtrasChange,
  departmentOptions,
  departmentsLoading,
  departmentsError,
  disabled = false,
  canSave,
  saving = false,
  onSave,
  onCancel,
  saveError = null,
  onDismissSaveError,
  attendanceSettingsPath,
}: EmployeeRegistrationWizardProps) {
  const roleOptions = useEmployeeRegistrationRoleOptions()
  const deviceList = useBiometricDeviceList({ isActive: true, limit: 100, page: 1 })
  const knownDeviceCodes = useMemo(
    () => deviceList.data?.items.map((d) => d.deviceCode) ?? undefined,
    [deviceList.data?.items],
  )
  const stepErrorOptions = useMemo(
    () => (knownDeviceCodes?.length ? { knownDeviceCodes } : undefined),
    [knownDeviceCodes],
  )

  const [stepIndex, setStepIndex] = useState(0)
  const step = EMPLOYEE_REGISTRATION_STEPS[stepIndex]
  const stepErrors = registrationStepErrors(step.id, form, extras, stepErrorOptions)
  const isReview = step.id === 'review'

  const departmentName = useMemo(() => {
    const match = departmentOptions.find((d) => d.id === extras.departmentId)
    return match?.name ?? form.department
  }, [departmentOptions, extras.departmentId, form.department])

  const roleLabel = useMemo(
    () => roleOptions.find((r) => r.value === extras.role)?.label ?? extras.role,
    [extras.role, roleOptions],
  )

  const allErrors = allRegistrationErrors(form, extras, stepErrorOptions)
  const progress = ((stepIndex + 1) / EMPLOYEE_REGISTRATION_STEPS.length) * 100

  function goToCompliance() {
    const index = EMPLOYEE_REGISTRATION_STEPS.findIndex((item) => item.id === 'compliance')
    if (index >= 0) setStepIndex(index)
    onDismissSaveError?.()
  }

  function goNext() {
    if (!canAdvanceRegistrationStep(step.id, form, extras, stepErrorOptions)) return
    setStepIndex((index) => Math.min(index + 1, EMPLOYEE_REGISTRATION_STEPS.length - 1))
  }

  function goBack() {
    setStepIndex((index) => Math.max(index - 1, 0))
  }

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-brand-500 transition-all duration-300"
            style={{ width: `${progress}%` }}
            role="progressbar"
            aria-valuenow={Math.round(progress)}
            aria-valuemin={0}
            aria-valuemax={100}
          />
        </div>
        <nav aria-label="Registration progress" className="overflow-x-auto pb-1">
          <ol className="flex min-w-max gap-2">
            {EMPLOYEE_REGISTRATION_STEPS.map((item, index) => {
              const active = index === stepIndex
              const complete = index < stepIndex
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    disabled={disabled || index > stepIndex}
                    onClick={() => index <= stepIndex && setStepIndex(index)}
                    className={cn(
                      'flex items-center gap-2 rounded-full border px-3 py-1.5 text-left text-xs font-medium transition-colors',
                      active
                        ? 'border-brand-500 bg-brand-50 text-brand-800'
                        : complete
                          ? 'border-border-soft bg-white text-navy'
                          : 'border-border-soft bg-muted/40 text-text-secondary',
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold',
                        complete
                          ? 'bg-brand-500 text-white'
                          : active
                            ? 'bg-brand-600 text-white'
                            : 'bg-muted text-text-secondary',
                      )}
                    >
                      {complete ? <Check className="h-3 w-3" aria-hidden /> : index + 1}
                    </span>
                    <span className="font-semibold">{item.title}</span>
                  </button>
                </li>
              )
            })}
          </ol>
        </nav>
      </div>

      <div>
        <p className="text-sm text-text-secondary">{step.description}</p>
      </div>

      {isReview && saveError ? (
        <EmployeeRegistrationSaveErrorPanel
          error={saveError}
          attendanceSettingsPath={attendanceSettingsPath}
          onFixOnCompliance={goToCompliance}
          onDismiss={() => onDismissSaveError?.()}
        />
      ) : null}

      {isReview ? (
        <EmployeeRegistrationReview
          form={form}
          extras={extras}
          departmentName={departmentName}
          roleLabel={roleLabel}
        />
      ) : step.id === 'compliance' ? (
        <EmployeeServerDetailsSection
          value={extras}
          onChange={onExtrasChange}
          disabled={disabled}
          roleOptions={roleOptions}
        />
      ) : (
        <EmployeeProfileForm
          value={form}
          onChange={onFormChange}
          readOnly={disabled}
          mode="create"
          registrationStep={stepToFormStep(step.id)}
          statusOptions={CREATE_ONBOARDING_EMPLOYMENT_STATUSES}
          departmentOptions={departmentOptions}
          departmentId={extras.departmentId}
          onDepartmentIdChange={(departmentId) =>
            onExtrasChange({ ...extras, departmentId })
          }
          departmentsLoading={departmentsLoading}
          departmentsError={departmentsError}
        />
      )}

      {!isReview && stepErrors.length > 0 ? (
        <div
          className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900"
          role="status"
        >
          <p className="font-medium">Complete this step before continuing:</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-4">
            {stepErrors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {isReview && allErrors.length > 0 ? (
        <div
          className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900"
          role="status"
        >
          <p className="font-medium">Fix these before saving:</p>
          <ul className="mt-1 max-h-40 list-disc space-y-0.5 overflow-y-auto pl-4">
            {allErrors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-soft pt-4">
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" disabled={disabled || stepIndex === 0} onClick={goBack}>
            Back
          </Button>
          <Button type="button" variant="ghost" disabled={disabled || saving} onClick={onCancel}>
            Cancel
          </Button>
        </div>
        <div className="flex flex-wrap gap-2">
          {isReview ? (
            <Button type="button" disabled={disabled || saving || !canSave} onClick={onSave}>
              {saving ? 'Saving…' : 'Save employee'}
            </Button>
          ) : (
            <Button
              type="button"
              disabled={disabled || !canAdvanceRegistrationStep(step.id, form, extras, stepErrorOptions)}
              onClick={goNext}
            >
              Continue
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
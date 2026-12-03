import type { EmployeeCreateExtras } from '../../api/employeeMappers'

import { PROFILE_FIELD_LABELS } from '../../api/employeeMappers'

import type { EmployeeProfileFormState } from '../../types/employeeProfile.types'

import { looksLikePunchUserId } from '../../utils/employeeBiometricDeviceUx'



type EmployeeRegistrationReviewProps = {

  form: EmployeeProfileFormState

  extras: EmployeeCreateExtras

  departmentName: string

  roleLabel: string

}



function ReviewRow({ label, value }: { label: string; value: string }) {

  if (!value.trim()) return null

  return (

    <div className="flex flex-col gap-0.5 rounded-lg border border-border-soft px-3 py-2 sm:flex-row sm:items-baseline sm:justify-between">

      <span className="text-xs font-medium text-text-secondary">{label}</span>

      <span className="text-sm font-medium text-navy sm:text-right">{value}</span>

    </div>

  )

}



export function EmployeeRegistrationReview({

  form,

  extras,

  departmentName,

  roleLabel,

}: EmployeeRegistrationReviewProps) {

  const rows: Array<{ label: string; value: string }> = [

    { label: PROFILE_FIELD_LABELS.employeeCode, value: form.employeeCode },

    { label: 'Name', value: [form.firstName, form.lastName].filter(Boolean).join(' ') },

    { label: PROFILE_FIELD_LABELS.bloodGroup, value: form.bloodGroup },

    { label: 'Work email', value: form.workEmail },

    { label: 'Mobile', value: form.personalMobile },

    { label: 'Department', value: departmentName },

    { label: PROFILE_FIELD_LABELS.designation, value: form.designation },

    { label: PROFILE_FIELD_LABELS.dateOfJoining, value: form.dateOfJoining },

    { label: PROFILE_FIELD_LABELS.employmentStatus, value: form.employmentStatus },

    { label: 'Login role', value: roleLabel },

    { label: PROFILE_FIELD_LABELS.permanentAddress, value: form.permanentAddress },

    { label: 'City / State', value: [form.city, form.state].filter(Boolean).join(', ') },

    { label: 'Biometric device code', value: extras.deviceId },

    { label: 'Employee ID on device', value: extras.deviceUserId },

  ]



  const deviceCodeLooksLikePunch = looksLikePunchUserId(extras.deviceId)



  return (

    <div className="space-y-3">

      <p className="text-sm text-text-secondary">

        Confirm the details below before saving. Only fields supported by employee onboarding are included.

      </p>

      {deviceCodeLooksLikePunch ? (

        <p

          className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900"

          role="status"

        >

          The biometric device code looks like a punch UserID ({extras.deviceId}). Use Compliance &amp;

          device to pick a registered device code, and move punch numbers to Employee ID on device.

        </p>

      ) : null}

      <div className="grid gap-2 sm:grid-cols-2">

        {rows.map((row) => (

          <ReviewRow key={row.label} label={row.label} value={row.value} />

        ))}

      </div>

    </div>

  )

}

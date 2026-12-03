import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/button'

import type { EmployeeCreateSaveError } from '../../utils/employeeCreateSaveErrors'

type EmployeeRegistrationSaveErrorPanelProps = {
  error: EmployeeCreateSaveError
  attendanceSettingsPath: string
  onFixOnCompliance: () => void
  onDismiss: () => void
}

export function EmployeeRegistrationSaveErrorPanel({
  error,
  attendanceSettingsPath,
  onFixOnCompliance,
  onDismiss,
}: EmployeeRegistrationSaveErrorPanelProps) {
  return (
    <div
      className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-950"
      role="alert"
    >
      <p className="font-semibold text-rose-900">{error.title}</p>
      <p className="mt-1 text-rose-900/90">{error.summary}</p>
      <p className="mt-2 text-xs font-medium uppercase tracking-wide text-rose-800/80">
        What you can do
      </p>
      <ul className="mt-1 list-disc space-y-1 pl-4 text-sm text-rose-900/90">
        {error.hints.map((hint) => (
          <li key={hint}>{hint}</li>
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap gap-2">
        {error.step === 'compliance' ? (
          <Button type="button" size="sm" variant="default" onClick={onFixOnCompliance}>
            Fix on Compliance &amp; device
          </Button>
        ) : null}
        <Button type="button" size="sm" variant="outline" asChild>
          <Link to={attendanceSettingsPath}>Attendance → Settings (devices)</Link>
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onDismiss}>
          Dismiss
        </Button>
      </div>
    </div>
  )
}
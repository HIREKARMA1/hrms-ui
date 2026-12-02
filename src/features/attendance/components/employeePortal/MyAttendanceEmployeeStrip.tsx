import type { AttendanceReportResult } from '../../types/api/attendanceReport.types'

type MyAttendanceEmployeeStripProps = {
  data?: AttendanceReportResult | null
  fallbackName?: string
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'ME'
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase()
  return `${parts[0]![0] ?? ''}${parts[1]![0] ?? ''}`.toUpperCase()
}

export function MyAttendanceEmployeeStrip({
  data,
  fallbackName = 'Employee',
}: MyAttendanceEmployeeStripProps) {
  const name = data?.employee?.fullName?.trim() || fallbackName
  const designation = data?.employee?.designation?.trim() || '—'
  const code = data?.employee?.employeeCode?.trim() || data?.employeeCode?.trim() || '—'
  const live = String(data?.source ?? '').toLowerCase() === 'live'

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border-soft bg-white px-4 py-3 shadow-[0_1px_2px_rgba(23,33,58,0.04)] sm:flex-row sm:items-center sm:justify-between sm:px-5">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-teal-soft text-sm font-bold text-teal">
          {initials(name)}
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-navy sm:text-base">{name}</p>
          <p className="truncate text-xs text-text-secondary sm:text-sm">
            {designation}
            <span className="mx-1.5 text-border-soft">·</span>
            Employee Code: <span className="font-medium text-navy">{code}</span>
          </p>
        </div>
      </div>
      <span
        className={`inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
          live ? 'bg-[#E7F6EC] text-[#16A34A]' : 'bg-[#EEF0F6] text-text-secondary'
        }`}
      >
        <span
          className={`h-1.5 w-1.5 rounded-full ${live ? 'bg-[#16A34A]' : 'bg-[#98A2B3]'}`}
          aria-hidden
        />
        {live ? 'Live' : 'Stored / Auto'}
      </span>
    </div>
  )
}

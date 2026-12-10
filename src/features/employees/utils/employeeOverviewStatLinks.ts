export const ATTENDANCE_OVERVIEW_SECTION = {
  present: 'attendance-present-today',
  absent: 'attendance-absent-today',
  onLeave: 'attendance-on-leave-today',
  late: 'attendance-late-today',
} as const

export const EMPLOYEE_OVERVIEW_SECTION = {
  present: 'employee-present-today',
  newJoiners: 'employee-new-joiners',
  probation: 'employee-on-probation',
  terminated: 'employee-terminated',
} as const

/** Directory UI status values accepted via `?status=`. */
export const EMPLOYEE_DIRECTORY_STATUS_PARAMS = [
  'Active',
  'Inactive',
  'On Leave',
  'Probation',
  'Terminated',
] as const

export type EmployeeDirectoryStatusParam = (typeof EMPLOYEE_DIRECTORY_STATUS_PARAMS)[number]

export type EmployeeDirectoryQuery = {
  status?: EmployeeDirectoryStatusParam
  /** Calendar-month new joiners filter. */
  joined?: 'this-month'
}

export type EmployeeOverviewStatId =
  | 'total'
  | 'active'
  | 'inactive'
  | 'activeInactive'
  | 'present'
  | 'absent'
  | 'onLeave'
  | 'late'

export type AttendanceOverviewStatId = 'total' | 'present' | 'absent' | 'leave' | 'late' | 'half'

export type WorkforceExtendedStatId =
  | 'total'
  | 'active'
  | 'inactive'
  | 'newJoiners'
  | 'probation'
  | 'terminated'

export function parseEmployeeDirectoryStatusParam(
  value: string | null | undefined,
): EmployeeDirectoryStatusParam | null {
  if (!value) return null
  const normalized = value.trim()
  const match = EMPLOYEE_DIRECTORY_STATUS_PARAMS.find(
    (status) => status.toLowerCase() === normalized.toLowerCase(),
  )
  if (match) return match
  // Allow backend-style enums from deep links.
  const backendMap: Record<string, EmployeeDirectoryStatusParam> = {
    ACTIVE: 'Active',
    INACTIVE: 'Inactive',
    ON_LEAVE: 'On Leave',
    PROBATION: 'Probation',
    TERMINATED: 'Terminated',
  }
  return backendMap[normalized.toUpperCase()] ?? null
}

export function employeeDirectoryPath(
  base: `/hradmin` | `/superadmin`,
  query: EmployeeDirectoryQuery = {},
): string {
  const params = new URLSearchParams()
  if (query.status) params.set('status', query.status)
  if (query.joined) params.set('joined', query.joined)
  const qs = params.toString()
  return qs ? `${base}/employees/directory?${qs}` : `${base}/employees/directory`
}

/** True when `dateOfJoining` falls in the current calendar month. */
export function isJoinedThisMonth(dateOfJoining: string, now = new Date()): boolean {
  const raw = dateOfJoining.trim()
  if (!raw) return false

  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(raw)
  if (iso) {
    const year = Number(iso[1])
    const month = Number(iso[2])
    return year === now.getFullYear() && month === now.getMonth() + 1
  }

  const parsed = new Date(raw)
  if (Number.isNaN(parsed.getTime())) return false
  return parsed.getFullYear() === now.getFullYear() && parsed.getMonth() === now.getMonth()
}

export function employeeOverviewStatPath(
  base: `/hradmin` | `/superadmin`,
  id: EmployeeOverviewStatId,
): string {
  switch (id) {
    case 'total':
      return employeeDirectoryPath(base)
    case 'active':
    case 'activeInactive':
      return employeeDirectoryPath(base, { status: 'Active' })
    case 'inactive':
      return employeeDirectoryPath(base, { status: 'Inactive' })
    case 'present':
      return attendanceOverviewStatPath(base, 'present')
    case 'absent':
      return attendanceOverviewStatPath(base, 'absent')
    case 'onLeave':
      return `${base}/leave/calendar`
    case 'late':
      return attendanceOverviewStatPath(base, 'late')
    default:
      return employeeDirectoryPath(base)
  }
}

export function workforceExtendedStatPath(
  base: `/hradmin` | `/superadmin`,
  id: WorkforceExtendedStatId,
): string {
  switch (id) {
    case 'total':
      return employeeDirectoryPath(base)
    case 'active':
      return employeeDirectoryPath(base, { status: 'Active' })
    case 'inactive':
      return employeeDirectoryPath(base, { status: 'Inactive' })
    case 'newJoiners':
      return employeeDirectoryPath(base, { joined: 'this-month' })
    case 'probation':
      return employeeDirectoryPath(base, { status: 'Probation' })
    case 'terminated':
      return employeeDirectoryPath(base, { status: 'Terminated' })
    default:
      return employeeDirectoryPath(base)
  }
}

export function attendanceOverviewStatPath(
  base: `/hradmin` | `/superadmin`,
  id: AttendanceOverviewStatId,
): string {
  switch (id) {
    case 'total':
      return employeeDirectoryPath(base)
    case 'present':
      return `${base}/attendance#${ATTENDANCE_OVERVIEW_SECTION.present}`
    case 'absent':
      return `${base}/attendance#${ATTENDANCE_OVERVIEW_SECTION.absent}`
    case 'leave':
      return `${base}/attendance#${ATTENDANCE_OVERVIEW_SECTION.onLeave}`
    case 'late':
      return `${base}/attendance#${ATTENDANCE_OVERVIEW_SECTION.late}`
    case 'half':
      return `${base}/attendance/daily`
    default:
      return `${base}/attendance`
  }
}

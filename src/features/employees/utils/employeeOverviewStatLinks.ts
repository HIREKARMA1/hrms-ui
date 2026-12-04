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

export type EmployeeOverviewStatId =
  | 'total'
  | 'activeInactive'
  | 'present'
  | 'absent'
  | 'onLeave'
  | 'late'

export function employeeOverviewStatPath(
  base: `/hradmin` | `/superadmin`,
  id: EmployeeOverviewStatId,
): string {
  switch (id) {
    case 'total':
      return `${base}/employees`
    case 'activeInactive':
      return `${base}/employees/directory`
    case 'present':
      return `${base}/employees#${EMPLOYEE_OVERVIEW_SECTION.present}`
    case 'absent':
      return `${base}/attendance#${ATTENDANCE_OVERVIEW_SECTION.absent}`
    case 'onLeave':
      return `${base}/leave/calendar`
    case 'late':
      return `${base}/attendance#${ATTENDANCE_OVERVIEW_SECTION.late}`
    default:
      return `${base}/employees`
  }
}

export type AttendanceOverviewStatId = 'total' | 'present' | 'absent' | 'leave' | 'late' | 'half'

export type WorkforceExtendedStatId =
  | 'total'
  | 'active'
  | 'inactive'
  | 'newJoiners'
  | 'probation'
  | 'terminated'

export function workforceExtendedStatPath(
  base: `/hradmin` | `/superadmin`,
  id: WorkforceExtendedStatId,
): string {
  switch (id) {
    case 'total':
      return `${base}/employees`
    case 'active':
    case 'inactive':
      return `${base}/employees/directory`
    case 'newJoiners':
      return `${base}/employees#${EMPLOYEE_OVERVIEW_SECTION.newJoiners}`
    case 'probation':
      return `${base}/employees#${EMPLOYEE_OVERVIEW_SECTION.probation}`
    case 'terminated':
      return `${base}/employees#${EMPLOYEE_OVERVIEW_SECTION.terminated}`
    default:
      return `${base}/employees`
  }
}

export function attendanceOverviewStatPath(
  base: `/hradmin` | `/superadmin`,
  id: AttendanceOverviewStatId,
): string {
  switch (id) {
    case 'total':
      return `${base}/employees`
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
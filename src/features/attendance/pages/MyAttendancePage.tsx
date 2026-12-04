import { APP_PAGE_SHELL } from '@/components/design/appUi'

import { MyAttendancePortal } from '../components/employeePortal/MyAttendancePortal'

/**
 * Employee portal — My Attendance.
 * Personal attendance report for the signed-in employee only.
 */
export function MyAttendancePage() {
  return (
    <div className={APP_PAGE_SHELL}>
      <MyAttendancePortal />
    </div>
  )
}

export default MyAttendancePage

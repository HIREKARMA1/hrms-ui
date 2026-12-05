import { useLocation } from 'react-router-dom'

import { useScrollToLocationHash } from '@/hooks/useScrollToLocationHash'

import { AdminAttendanceMobileOverview } from '@/features/attendance/components/AdminAttendanceMobileOverview'
import { adminWorkspaceFromPath } from '@/features/rbac/utils/adminWorkspaceFromPath'
import { AbsentTodayEmployees } from '@/features/employees/components/AbsentTodayEmployees'
import { AttendanceAnalytics } from '@/features/employees/components/AttendanceAnalytics'
import { LateArrivalsTodayEmployees } from '@/features/employees/components/LateArrivalsTodayEmployees'
import { OnLeaveTodayEmployees } from '@/features/employees/components/OnLeaveTodayEmployees'
import { PresentTodayEmployees } from '@/features/employees/components/PresentTodayEmployees'
import { Feature } from '@/features/rbac/components/Feature'

import {
  AttendanceOverviewRegularizations,
  AttendanceOverviewTodaySummary,
  AttendanceStats,
} from '../components'

export function AttendanceOverviewPage() {
  const pathname = useLocation().pathname
  const linkBase = adminWorkspaceFromPath(pathname) ?? undefined
  useScrollToLocationHash()

  const mobilePrefix =
    linkBase === '/hradmin' || linkBase === '/superadmin' ? linkBase : null

  return (
    <>
      {mobilePrefix ? (
        <div className="lg:hidden">
          <AdminAttendanceMobileOverview prefix={mobilePrefix} />
        </div>
      ) : null}

      <div className={mobilePrefix ? 'mx-auto hidden w-full max-w-[1400px] flex-col gap-6 pb-8 lg:flex' : 'mx-auto flex w-full max-w-[1400px] flex-col gap-6 pb-8'}>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy">Attendance Overview</h1>
        </div>

        <Feature name="employee.stats">
          <AttendanceStats linkBase={linkBase} />
        </Feature>

        <Feature name="employee.stats">
          <AttendanceOverviewTodaySummary />
        </Feature>

        <Feature name="employee.stats">
          <div className="flex flex-col gap-6">
            <PresentTodayEmployees />
            <AbsentTodayEmployees />
            <Feature name="employee.leaveAnalytics">
              <OnLeaveTodayEmployees />
            </Feature>
            <LateArrivalsTodayEmployees />
          </div>
        </Feature>

        <Feature name="employee.attendanceAnalytics">
          <AttendanceAnalytics />
        </Feature>

        <Feature name="attendance.regularization">
          <AttendanceOverviewRegularizations />
        </Feature>
      </div>
    </>
  )
}

export default AttendanceOverviewPage

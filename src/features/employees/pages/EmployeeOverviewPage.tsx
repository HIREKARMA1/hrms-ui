import { CalendarRange } from 'lucide-react'
import { useMemo, useState } from 'react'

import {
  APP_PAGE_INTRO,
  APP_PAGE_SUBTITLE,
  APP_PAGE_TITLE,
} from '@/components/design/appUi'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Feature } from '@/features/rbac/components/Feature'

import { AttendanceAnalytics } from '../components/AttendanceAnalytics'
import { DepartmentDistribution } from '../components/DepartmentDistribution'
import { EmployeeAttrition } from '../components/EmployeeAttrition'
import { EmployeeStatsCards } from '../components/EmployeeStatsCards'
import { LeaveAnalytics } from '../components/LeaveAnalytics'
import { MonthlyPayrollOverview } from '../components/MonthlyPayrollOverview'
import { NewJoiners } from '../components/NewJoiners'
import { RecentlyAddedEmployees } from '../components/RecentlyAddedEmployees'
import { UpcomingBirthdays } from '../components/UpcomingBirthdays'
import { WorkAnniversaries } from '../components/WorkAnniversaries'
import { WorkforceExtendedStats } from '../components/WorkforceExtendedStats'
import type { DateRangePreset } from '../types/employeeDashboard.types'
import { dashboardPeriodRange, formatDashboardDate } from '../utils/dashboardDateRange'

export function EmployeeOverviewPage() {
  const [dateRange, setDateRange] = useState<Exclude<DateRangePreset, 'custom'>>('this-month')
  const [dateRangeOpen, setDateRangeOpen] = useState(false)
  const range = useMemo(() => dashboardPeriodRange(dateRange), [dateRange])

  return (
    <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-4 lg:gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between lg:gap-4">
        <div className={APP_PAGE_INTRO}>
          <h1 className={APP_PAGE_TITLE}>Employee Management</h1>
          <p className={APP_PAGE_SUBTITLE}>
            Overview of your organization&apos;s workforce and employee analytics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            open={dateRangeOpen}
            onOpenChange={setDateRangeOpen}
            value={dateRange}
            onValueChange={(value) =>
              setDateRange(value as Exclude<DateRangePreset, 'custom'>)
            }
          >
            <SelectTrigger className="h-10 min-w-0 flex-1 rounded-xl border-[#E2E6EF] bg-white sm:w-[170px] sm:flex-none">
              <SelectValue placeholder="Date range" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="this-week">This Week</SelectItem>
              <SelectItem value="this-month">This Month</SelectItem>
              <SelectItem value="last-month">Last Month</SelectItem>
            </SelectContent>
          </Select>
          <Button
            type="button"
            variant="outline"
            className="h-10 min-w-0 flex-1 gap-2 rounded-xl border-[#E2E6EF] bg-white sm:flex-none"
          >
            <CalendarRange className="h-4 w-4" />
            {formatDashboardDate(range.startDate)} – {formatDashboardDate(range.endDate)}
          </Button>
        </div>
      </div>

      <Feature name="employee.stats">
        <EmployeeStatsCards />
      </Feature>

      <Feature name="employee.workforceExtended">
        <WorkforceExtendedStats />
      </Feature>

      <div className="grid gap-4 xl:grid-cols-2">
        <Feature name="employee.birthdays">
          <UpcomingBirthdays />
        </Feature>
        <Feature name="employee.anniversaries">
          <WorkAnniversaries />
        </Feature>
      </div>

      <Feature name="employee.newJoiners">
        <NewJoiners />
      </Feature>

      <div className="grid gap-4 xl:grid-cols-2">
        <Feature name="employee.departmentDistribution">
          <DepartmentDistribution />
        </Feature>
        <Feature name="employee.attendanceAnalytics">
          <AttendanceAnalytics />
        </Feature>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Feature name="employee.leaveAnalytics">
          <LeaveAnalytics />
        </Feature>
        <Feature name="employee.attrition">
          <EmployeeAttrition />
        </Feature>
      </div>

      <Feature name="employee.payrollOverview">
        <MonthlyPayrollOverview />
      </Feature>

      <Feature name="employee.workforceExtended">
        <RecentlyAddedEmployees />
      </Feature>
    </div>
  )
}

export default EmployeeOverviewPage

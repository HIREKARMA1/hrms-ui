/**
 * HR policy attendance report — Attendance Reports page (summary + policy days).
 */
import { useCallback, useState } from 'react'
import { CalendarDays } from 'lucide-react'
import { Button } from '@/components/ui/button'

import type { EmployeeRecord } from '@/features/employees/api/employeeMappers'

import { useAttendancePermissions } from '../hooks'
import { useAttendanceReportRangeState } from '../hooks/useAttendanceReportRangeState'
import type { HrLookupMode } from '../hooks/useHrAttendanceReportActive'
import { useHrAttendanceReportActive } from '../hooks/useHrAttendanceReportActive'
import { AttendancePolicyReportResultSection } from './reports/AttendancePolicyReportResultSection'
import { AttendanceMonthlyReportCalendar } from './reports/AttendanceMonthlyReportCalendar'
import { AttendanceReportEmployeePicker } from './reports/AttendanceReportEmployeePicker'
import { AttendancePolicyReportEmployeeStrip } from './reports/policyReport/AttendancePolicyReportEmployeeStrip'
import { AttendancePolicyReportFetchState } from './reports/policyReport/AttendancePolicyReportFetchState'
import { AttendancePolicyReportFilterGrid } from './reports/policyReport/AttendancePolicyReportFilterGrid'
import {
  policyCardClass,
  policyPrimaryText,
  policySecondaryText,
} from './reports/policyReport/attendancePolicyReportUi'

export function HrAttendancePolicyReport() {
  const { canViewEmployeeReports } = useAttendancePermissions()
  const [mode, setMode] = useState<HrLookupMode>('code')
  const [employeeCodeInput, setEmployeeCodeInput] = useState('')
  const [employeeIdInput, setEmployeeIdInput] = useState('')
  const [showMonthlyCalendar, setShowMonthlyCalendar] = useState(false)
  const { range, setRange, source, setSource, rangeError, singleDay } =
    useAttendanceReportRangeState()
  const { active, days, activeLookup, lookupReady, submitLookup } = useHrAttendanceReportActive(
    range,
    source,
    rangeError,
    singleDay,
  )

  const onRosterSelect = useCallback((record: EmployeeRecord) => {
    setMode('code')
    setEmployeeCodeInput(record.profile.employeeId)
    setEmployeeIdInput(record.server.id)
  }, [])

  const showResult = lookupReady && !active.isError && !rangeError && Boolean(active.data)

  if (!canViewEmployeeReports) {
    return (
      <div className={policyCardClass}>
        <div className="border-b border-[#E2E6EF] px-[22px] py-4">
          <h2 className={`text-base font-semibold ${policyPrimaryText}`}>Attendance report (policy)</h2>
        </div>
        <div className="px-[22px] py-4">
          <p className={`text-sm ${policySecondaryText}`}>
            Your role does not include permission to view employee attendance reports.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className={policyCardClass}>
        <div className="border-b border-[#E2E6EF] px-[22px] py-4">
          <h2 className={`text-base font-semibold ${policyPrimaryText}`}>Attendance report (policy)</h2>
        </div>
        <AttendancePolicyReportFilterGrid
          mode={mode}
          onModeChange={setMode}
          employeeCode={employeeCodeInput}
          onEmployeeCodeChange={setEmployeeCodeInput}
          employeeId={employeeIdInput}
          onEmployeeIdChange={setEmployeeIdInput}
          onSubmit={() => submitLookup(mode, employeeCodeInput, employeeIdInput)}
          employeePicker={
            <AttendanceReportEmployeePicker
              selectedCode={employeeCodeInput}
              onSelect={onRosterSelect}
            />
          }
          idPrefix="hr-policy"
          range={range}
          onRangeChange={setRange}
          source={source}
          onSourceChange={setSource}
          onRefresh={() => void active.refetch()}
          refreshDisabled={!lookupReady || active.isFetching || Boolean(rangeError)}
          isFetching={active.isFetching}
        />
        {showResult && active.data ? (
          <AttendancePolicyReportEmployeeStrip data={active.data} dayCount={days.length} />
        ) : null}
        {showResult && active.data && activeLookup ? (
          <div className="border-t border-[#E2E6EF] px-[22px] py-4">
            <Button type="button" variant="outline" onClick={() => setShowMonthlyCalendar((open) => !open)}>
              <CalendarDays className="mr-2 h-4 w-4" />
              {showMonthlyCalendar ? 'Hide monthly attendance report' : 'Generate monthly attendance report'}
            </Button>
          </div>
        ) : null}
      </div>

      <AttendancePolicyReportFetchState
        rangeError={rangeError}
        placeholder={
          !lookupReady
            ? 'Choose an employee or enter code / ID, then click Load report.'
            : null
        }
        isLoading={lookupReady && active.isFetching && !active.data}
        isError={lookupReady && active.isError}
        error={active.error}
        loadingMessage="Loading attendance report…"
        errorFallback="Could not load the attendance report."
      />

      {showResult && active.data ? (
        <AttendancePolicyReportResultSection data={active.data} days={days} />
      ) : null}
      {showMonthlyCalendar && active.data && activeLookup ? (
        <AttendanceMonthlyReportCalendar
          employee={{
            ...activeLookup,
            employeeCode: activeLookup.employeeCode ?? '',
            employeeId: activeLookup.employeeId ?? '',
          }}
          source={source}
          initialDate={active.data.toDate ?? range.toDate}
        />
      ) : null}
    </div>
  )
}

/**
 * HR policy attendance report — Attendance Reports page (summary + policy days).
 */
import { useCallback, useEffect, useState } from 'react'

import type { EmployeeRecord } from '@/features/employees/api/employeeMappers'

import { useAttendancePermissions } from '../hooks'
import { useAttendanceReportRangeState } from '../hooks/useAttendanceReportRangeState'
import type { HrLookupMode } from '../hooks/useHrAttendanceReportActive'
import { useHrAttendanceReportActive } from '../hooks/useHrAttendanceReportActive'
import { AttendancePolicyReportResultSection } from './reports/AttendancePolicyReportResultSection'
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
  const { range, setRange, source, setSource, rangeError, singleDay } =
    useAttendanceReportRangeState()
  const { active, days, activeLookup, lookupReady, submitLookup } = useHrAttendanceReportActive(
    range,
    source,
    rangeError,
    singleDay,
  )

  const [loadPending, setLoadPending] = useState(false)
  const isLoadingReport = loadPending || active.isFetching

  // Keep the spinner until RTK actually starts fetching (don't clear on the click render).
  useEffect(() => {
    if (active.isFetching) setLoadPending(false)
  }, [active.isFetching])

  const onRosterSelect = useCallback((record: EmployeeRecord) => {
    setMode('code')
    setEmployeeCodeInput(record.profile.employeeId)
    setEmployeeIdInput(record.server.id)
  }, [])

  const handleLoadReport = () => {
    const code = employeeCodeInput.trim()
    const id = employeeIdInput.trim()
    if (mode === 'code' ? !code : !id) return
    setLoadPending(true)
    const sameLookup =
      lookupReady &&
      activeLookup?.mode === mode &&
      (mode === 'code'
        ? activeLookup.employeeCode === code
        : activeLookup.employeeId === id)
    submitLookup(mode, employeeCodeInput, employeeIdInput)
    if (sameLookup) {
      void active.refetch().finally(() => setLoadPending(false))
    }
  }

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
          onSubmit={handleLoadReport}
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
          refreshDisabled={!lookupReady || isLoadingReport || Boolean(rangeError)}
          isFetching={isLoadingReport}
        />
        {showResult && active.data ? (
          <AttendancePolicyReportEmployeeStrip data={active.data} dayCount={days.length} />
        ) : null}
      </div>

      <AttendancePolicyReportFetchState
        rangeError={rangeError}
        placeholder={
          !lookupReady
            ? 'Choose an employee or enter code / ID, then click Load report.'
            : null
        }
        isLoading={lookupReady && isLoadingReport && !active.data}
        isError={lookupReady && active.isError}
        error={active.error}
        loadingMessage="Loading attendance report…"
        errorFallback="Could not load the attendance report."
      />

      {showResult && active.data ? (
        <AttendancePolicyReportResultSection data={active.data} days={days} />
      ) : null}
    </div>
  )
}

/**
 * State and actions for PayrollProvider — keeps the provider file small.
 * Used only by PayrollProvider in context/PayrollProvider.tsx.
 */

import { useCallback, useEffect, useMemo, useState } from 'react'

import { store } from '@/app/store'

import { payrollApi } from '../api/payrollApi'
import { PAYROLL_STAGES } from '../constants/payrollStages'
import { companyDefaultSettings } from '../services/companyDefaults'
import {
  getRevisions,
  saveSalaryStructure,
  saveSettings,
  updateEmployeeMonthlyInputs,
} from '../services/payrollService'
import type { EmployeeMonthlyInputsPatch } from '../services/payrollService'
import type { FinalSettlement } from '../types/finalSettlement'
import type { PayrollEmployee, PayrollStage } from '../types/payroll'
import type { PayrollSettings } from '../types/payrollSettings'
import type { SalaryRevision, SalaryStructure } from '../types/salaryStructure'
import type { BonusRun, IncentiveEntry, OvertimeEntry } from '../types/variablePay'
import { buildAlerts } from '../utils/buildAlerts'
import { enrichEmployees } from '../utils/calculatePayroll'
import { defaultPayrollMonth } from '../utils/defaultPayrollMonth'
import { filterEmployeesForPayrollMonth } from '../utils/employeeExit'
import { summarizePayroll } from '../utils/summarizePayroll'
import { applyStatusChange } from './payrollActions'
import { loadPayrollBundle } from './loadPayrollBundle'
import { fetchRevisionsLive, saveSalaryStructureLive } from './saveSalaryStructureLive'
import { usePayrollVariablePayActions } from './usePayrollVariablePayActions'

function hasToken() {
  return Boolean(store.getState().auth.accessToken)
}

export function usePayrollProviderState() {
  const [rawEmployees, setRawEmployees] = useState<PayrollEmployee[]>([])
  const [settings, setSettings] = useState<PayrollSettings>(companyDefaultSettings)
  const [structures, setStructures] = useState<SalaryStructure[]>([])
  const [overtime, setOvertime] = useState<OvertimeEntry[]>([])
  const [incentives, setIncentives] = useState<IncentiveEntry[]>([])
  const [bonusRuns, setBonusRuns] = useState<BonusRun[]>([])
  const [settlements, setSettlements] = useState<FinalSettlement[]>([])
  const [payrollMonth, setPayrollMonth] = useState(defaultPayrollMonth)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [warning, setWarning] = useState<string | null>(null)
  const [payrollStage, setPayrollStage] = useState<PayrollStage>('Approved')
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null)
  const [runDialogOpen, setRunDialogOpen] = useState(false)

  const variablePayActions = usePayrollVariablePayActions({
    setOvertime,
    setIncentives,
    setBonusRuns,
    setSettlements,
  })

  const load = useCallback(() => {
    setLoading(true)
    setError(null)
    setWarning(null)
    loadPayrollBundle()
      .then((bundle) => {
        setRawEmployees(bundle.employees)
        setSettings(bundle.settings)
        setStructures(bundle.structures)
        setOvertime(bundle.overtime)
        setIncentives(bundle.incentives)
        setBonusRuns(bundle.bonusRuns)
        setSettlements(bundle.settlements)
        setWarning(bundle.apiError)
        setLoading(false)
      })
      .catch((cause: Error) => {
        setError(cause.message)
        setLoading(false)
      })
  }, [])

  useEffect(() => {
    const handle = window.setTimeout(() => load(), 0)
    return () => window.clearTimeout(handle)
  }, [load])

  const payrollEmployees = useMemo(
    () => filterEmployeesForPayrollMonth(rawEmployees, settlements, payrollMonth),
    [rawEmployees, settlements, payrollMonth],
  )

  const employees = useMemo(
    () =>
      enrichEmployees(
        payrollEmployees,
        settings,
        structures,
        payrollMonth,
        overtime,
        bonusRuns,
        incentives,
      ),
    [payrollEmployees, settings, structures, payrollMonth, overtime, bonusRuns, incentives],
  )

  const summary = useMemo(() => summarizePayroll(employees), [employees])
  const alerts = useMemo(() => buildAlerts(employees), [employees])

  const updateStatus = useCallback((id: string, status: PayrollEmployee['status']) => {
    setRawEmployees((current) => applyStatusChange(current, id, status))
  }, [])

  const findPayslipIdForEmployee = useCallback(
    async (employeeId: string) => {
      const [yearStr, monthStr] = payrollMonth.split('-')
      const year = Number(yearStr)
      const month = Number(monthStr)
      const result = await store.dispatch(
        payrollApi.endpoints.listPayslips.initiate({
          employeeId,
          year,
          month,
          page: 1,
          limit: 10,
        }),
      )
      if (!('data' in result) || !result.data?.items?.length) return null
      const items = result.data.items as Array<{ id: string }>
      return items[0]?.id ?? null
    },
    [payrollMonth],
  )

  const markAsPaid = useCallback(
    async (id: string) => {
      if (hasToken()) {
        const payslipId = await findPayslipIdForEmployee(id)
        if (payslipId) {
          await store
            .dispatch(
              payrollApi.endpoints.updatePayslipStatus.initiate({
                id: payslipId,
                salaryPaymentStatus: 'SENT',
              }),
            )
            .unwrap()
        }
      }
      updateStatus(id, 'Paid')
    },
    [findPayslipIdForEmployee, updateStatus],
  )

  const advancePayrollStage = useCallback(() => {
    const index = PAYROLL_STAGES.indexOf(payrollStage)
    if (index < PAYROLL_STAGES.length - 1) {
      setPayrollStage(PAYROLL_STAGES[index + 1])
    }
  }, [payrollStage])

  const handleSaveSettings = useCallback(async (next: PayrollSettings) => {
    setSettings(await saveSettings(next))
  }, [])

  const handleSaveStructure = useCallback(
    async (structure: SalaryStructure, reason: string) => {
      if (hasToken()) {
        const saved = await saveSalaryStructureLive(structure, reason)
        setStructures((current) => {
          const withoutEmployee = current.filter((item) => item.employeeId !== saved.employeeId)
          return [saved, ...withoutEmployee]
        })
        load()
        return
      }
      const saved = await saveSalaryStructure(structure, reason)
      setStructures((current) =>
        current.map((item) => (item.id === saved.id ? saved : item)),
      )
    },
    [load],
  )

  const handleFetchRevisions = useCallback(
    async (employeeId: string): Promise<SalaryRevision[]> => {
      if (hasToken()) {
        const structure = structures.find((item) => item.employeeId === employeeId)
        if (!structure) return []
        return fetchRevisionsLive(structure.id, employeeId)
      }
      return getRevisions(employeeId)
    },
    [structures],
  )

  const handleUpdateEmployeeMonthlyInputs = useCallback(
    async (employeeId: string, patch: EmployeeMonthlyInputsPatch) => {
      const saved = await updateEmployeeMonthlyInputs(employeeId, patch)
      setRawEmployees((current) =>
        current.map((item) => (item.id === saved.id ? saved : item)),
      )
    },
    [],
  )

  return {
    employees,
    rawEmployees,
    settings,
    structures,
    overtime,
    incentives,
    bonusRuns,
    settlements,
    payrollMonth,
    setPayrollMonth,
    summary,
    alerts,
    loading,
    error,
    warning,
    reload: load,
    saveSettings: handleSaveSettings,
    saveSalaryStructure: handleSaveStructure,
    updateEmployeeMonthlyInputs: handleUpdateEmployeeMonthlyInputs,
    fetchRevisions: handleFetchRevisions,
    payrollStage,
    setPayrollStage,
    advancePayrollStage,
    selectedEmployeeId,
    setSelectedEmployeeId,
    markAsPaid: (id: string) => {
      void markAsPaid(id)
    },
    holdSalary: (id: string) => updateStatus(id, 'On Hold'),
    retryPayment: (id: string) => updateStatus(id, 'Pending'),
    releaseSalary: (id: string) => updateStatus(id, 'Pending'),
    runDialogOpen,
    setRunDialogOpen,
    ...variablePayActions,
  }
}

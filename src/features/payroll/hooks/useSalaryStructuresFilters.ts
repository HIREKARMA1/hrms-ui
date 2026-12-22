/**
 * Search, department and status filters for the salary structures employee list.
 * Used by SalaryStructuresTab.
 */

import { useMemo, useState } from 'react'

import type { PayrollEmployee } from '../types/payroll'
import type { SalaryStructure } from '../types/salaryStructure'
import { computeStructurePreview } from '../utils/computeStructurePreview'
import { structureTotals } from '../utils/mapSalaryVersion'
import type { PayrollSettings } from '../types/payrollSettings'

export type SalaryStructureEmployeeRow = {
  employee: PayrollEmployee
  structure: SalaryStructure | null
  configured: boolean
  ctc: number
  gross: number
  inHand: number
}

export type SalaryStructureStatusFilter = 'all' | 'configured' | 'not_set'

type Options = {
  employees: PayrollEmployee[]
  structures: SalaryStructure[]
  settings: PayrollSettings
  payrollMonth: string
}

export function useSalaryStructuresFilters({
  employees,
  structures,
  settings,
  payrollMonth,
}: Options) {
  const [searchQuery, setSearchQuery] = useState('')
  const [department, setDepartment] = useState('all')
  const [status, setStatus] = useState<SalaryStructureStatusFilter>('all')

  const rows = useMemo((): SalaryStructureEmployeeRow[] => {
    const byEmployee = new Map(structures.map((item) => [item.employeeId, item]))
    return employees.map((employee) => {
      const structure = byEmployee.get(employee.id) ?? null
      if (!structure) {
        return { employee, structure: null, configured: false, ctc: 0, gross: 0, inHand: 0 }
      }
      const totals = structureTotals(structure)
      if (totals) {
        return {
          employee,
          structure,
          configured: true,
          ctc: totals.ctc,
          gross: totals.gross,
          inHand: totals.inHand,
        }
      }
      const preview = computeStructurePreview(settings, structure, payrollMonth)
      return {
        employee,
        structure,
        configured: true,
        ctc: preview.gross + preview.employerPf + preview.employerEsi,
        gross: preview.gross,
        inHand: preview.gross - preview.employeePf - preview.employeeEsi - preview.professionalTax,
      }
    })
  }, [employees, structures, settings, payrollMonth])

  const filteredRows = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return rows.filter(({ employee, configured }) => {
      const matchesSearch =
        query.length === 0 ||
        employee.name.toLowerCase().includes(query) ||
        employee.employeeCode.toLowerCase().includes(query)
      const matchesDepartment = department === 'all' || employee.department === department
      const matchesStatus =
        status === 'all' || (status === 'configured' ? configured : !configured)
      return matchesSearch && matchesDepartment && matchesStatus
    })
  }, [department, rows, searchQuery, status])

  return {
    searchQuery,
    setSearchQuery,
    department,
    setDepartment,
    status,
    setStatus,
    filteredRows,
    allRows: rows,
  }
}

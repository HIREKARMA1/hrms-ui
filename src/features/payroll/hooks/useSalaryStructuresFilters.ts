/**
 * Search and department filters for the salary structures employee list.
 * Used by SalaryStructuresTab.
 */

import { useMemo, useState } from 'react'

import type { PayrollEmployee } from '../types/payroll'
import type { SalaryStructure } from '../types/salaryStructure'
import { computeStructurePreview } from '../utils/computeStructurePreview'
import type { PayrollSettings } from '../types/payrollSettings'

export type SalaryStructureEmployeeRow = {
  employee: PayrollEmployee
  structure: SalaryStructure | null
  configured: boolean
  gross: number
  annualCtc: number
}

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

  const rows = useMemo((): SalaryStructureEmployeeRow[] => {
    const byEmployee = new Map(structures.map((item) => [item.employeeId, item]))
    return employees.map((employee) => {
      const structure = byEmployee.get(employee.id) ?? null
      if (!structure) {
        return {
          employee,
          structure: null,
          configured: false,
          gross: 0,
          annualCtc: 0,
        }
      }
      const preview = computeStructurePreview(settings, structure, payrollMonth)
      return {
        employee,
        structure,
        configured: true,
        gross: preview.gross,
        annualCtc: preview.annualCtc,
      }
    })
  }, [employees, structures, settings, payrollMonth])

  const filteredRows = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return rows.filter(({ employee }) => {
      const matchesSearch =
        query.length === 0 ||
        employee.name.toLowerCase().includes(query) ||
        employee.employeeCode.toLowerCase().includes(query)
      const matchesDepartment = department === 'all' || employee.department === department
      return matchesSearch && matchesDepartment
    })
  }, [department, rows, searchQuery])

  return { searchQuery, setSearchQuery, department, setDepartment, filteredRows, allRows: rows }
}

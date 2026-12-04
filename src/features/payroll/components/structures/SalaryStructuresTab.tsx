/**
 * Salary Structures page: employee list → click opens structure config dialog.
 * After structures are saved, Employee Payroll can process salary.
 */

import { useMemo, useState } from 'react'

import { usePayroll } from '../../hooks/usePayroll'
import { useSalaryStructuresFilters } from '../../hooks/useSalaryStructuresFilters'
import type { SalaryStructure } from '../../types/salaryStructure'
import { emptyStructureForEmployee } from '../../utils/emptyStructureForEmployee'
import { SalaryStructuresTable } from './SalaryStructuresTable'
import { StructureDetailPanel } from './StructureDetailPanel'

export function SalaryStructuresTab() {
  const { settings, structures, payrollMonth, rawEmployees } = usePayroll()
  const filters = useSalaryStructuresFilters({
    employees: rawEmployees,
    structures,
    settings,
    payrollMonth,
  })
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null)
  const [draftStructure, setDraftStructure] = useState<SalaryStructure | null>(null)

  const selectedStructure = useMemo(() => {
    if (draftStructure) return draftStructure
    if (!selectedEmployeeId) return null
    return structures.find((item) => item.employeeId === selectedEmployeeId) ?? null
  }, [draftStructure, selectedEmployeeId, structures])

  function handleSelect(employeeId: string) {
    const existing = structures.find((item) => item.employeeId === employeeId)
    if (existing) {
      setDraftStructure(null)
      setSelectedEmployeeId(employeeId)
      return
    }
    const employee = rawEmployees.find((item) => item.id === employeeId)
    if (!employee) return
    setSelectedEmployeeId(employeeId)
    setDraftStructure(emptyStructureForEmployee(employee))
  }

  return (
    <>
      <SalaryStructuresTable
        filters={filters}
        selectedEmployeeId={selectedEmployeeId}
        onSelect={handleSelect}
      />
      <StructureDetailPanel
        structure={selectedStructure}
        onClose={() => {
          setSelectedEmployeeId(null)
          setDraftStructure(null)
        }}
      />
    </>
  )
}

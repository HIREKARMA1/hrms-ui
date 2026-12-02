/**
 * Salary structures list and detail panel on the Structures page tab.
 * Rendered from PayrollPage when the Structures tab is active.
 */

import { useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

import { usePayroll } from '../../hooks/usePayroll'
import { useSalaryStructuresFilters } from '../../hooks/useSalaryStructuresFilters'
import type { SalaryStructure } from '../../types/salaryStructure'
import { SalaryStructuresTable } from './SalaryStructuresTable'
import { StructureDetailPanel } from './StructureDetailPanel'

function emptyStructureForEmployee(employee: {
  id: string
  name: string
  employeeCode: string
  department: SalaryStructure['department']
}): SalaryStructure {
  const today = new Date().toISOString().slice(0, 10)
  return {
    id: `new-${employee.id}`,
    employeeId: employee.id,
    employeeCode: employee.employeeCode,
    employeeName: employee.name,
    department: employee.department,
    componentValues: { basic: 0, hra: 0, conveyance: 0, special: 0, other: 0 },
    flags: {
      pfApplicable: true,
      esiApplicable: true,
      professionalTaxApplicable: true,
    },
    defaultPayCycleDay: 20,
    effectiveFrom: today,
    revisionCount: 0,
  }
}

export function SalaryStructuresTab() {
  const { settings, structures, payrollMonth, rawEmployees } = usePayroll()
  const filters = useSalaryStructuresFilters({ structures, settings, payrollMonth })
  const [selectedStructureId, setSelectedStructureId] = useState<string | null>(null)
  const [draftStructure, setDraftStructure] = useState<SalaryStructure | null>(null)
  const [newEmployeeId, setNewEmployeeId] = useState('')

  const employeesMissingStructure = useMemo(() => {
    const withStructure = new Set(structures.map((s) => s.employeeId))
    return rawEmployees.filter((e) => !withStructure.has(e.id))
  }, [rawEmployees, structures])

  const selectedStructure = useMemo(() => {
    if (draftStructure) return draftStructure
    return structures.find((item) => item.id === selectedStructureId) ?? null
  }, [draftStructure, selectedStructureId, structures])

  function handleCreateNew() {
    const employee = employeesMissingStructure.find((e) => e.id === newEmployeeId)
    if (!employee) return
    setDraftStructure(emptyStructureForEmployee(employee))
    setSelectedStructureId(null)
  }

  return (
    <>
      {employeesMissingStructure.length > 0 ? (
        <div className="mb-4 flex flex-wrap items-end gap-2 rounded-xl border border-hrms-border bg-white p-3">
          <div className="min-w-[220px] flex-1">
            <p className="mb-1.5 text-xs font-medium text-hrms-text-secondary">New structure</p>
            <Select value={newEmployeeId || undefined} onValueChange={setNewEmployeeId}>
              <SelectTrigger>
                <SelectValue placeholder="Employee without structure" />
              </SelectTrigger>
              <SelectContent>
                {employeesMissingStructure.map((employee) => (
                  <SelectItem key={employee.id} value={employee.id}>
                    {employee.employeeCode} · {employee.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button type="button" disabled={!newEmployeeId} onClick={handleCreateNew}>
            Create structure
          </Button>
        </div>
      ) : null}
      <SalaryStructuresTable
        filters={filters}
        selectedStructureId={selectedStructureId}
        onSelect={(id) => {
          setDraftStructure(null)
          setSelectedStructureId(id)
        }}
      />
      <StructureDetailPanel
        structure={selectedStructure}
        onClose={() => {
          setSelectedStructureId(null)
          setDraftStructure(null)
          setNewEmployeeId('')
        }}
      />
    </>
  )
}

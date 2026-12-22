/**
 * Salary Structures: employee list (Set salary / Edit / Revise, Bulk revise, Export)
 * and the salary components master.
 */

import { Download, Plus } from 'lucide-react'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { usePermissions } from '@/features/rbac/hooks/usePermissions'

import type { SalaryComponentDto } from '../../api/payrollApi'
import { usePayroll } from '../../hooks/usePayroll'
import { usePayrollToast } from '../../hooks/usePayrollToast'
import { useSalaryStructuresFilters } from '../../hooks/useSalaryStructuresFilters'
import { downloadBlob } from '../../utils/downloadBlob'
import { salaryStructuresCsv } from '../../utils/salaryStructuresCsv'
import { BulkReviseDialog } from './BulkReviseDialog'
import {
  ConfigureStructureDialog,
  type ConfigureMode,
  type ConfigurePreset,
  type ConfigureTab,
} from './ConfigureStructureDialog'
import { ReviseSalaryDialog } from './ReviseSalaryDialog'
import { SalaryComponentDialog } from './SalaryComponentDialog'
import { SalaryComponentsMasterTab } from './SalaryComponentsMasterTab'
import { SalaryStructuresTable } from './SalaryStructuresTable'

type View = 'employees' | 'components'

type ConfigureState = {
  employeeId: string
  mode: ConfigureMode
  tab?: ConfigureTab
  preset?: ConfigurePreset
}

export function SalaryStructuresTab() {
  const { settings, structures, payrollMonth, rawEmployees, reload } = usePayroll()
  const { showToast } = usePayrollToast()
  const { can } = usePermissions()
  const canManageComponents = can('payroll:settings_manage')
  const filters = useSalaryStructuresFilters({
    employees: rawEmployees,
    structures,
    settings,
    payrollMonth,
  })

  const [view, setView] = useState<View>('employees')
  const [configure, setConfigure] = useState<ConfigureState | null>(null)
  const [reviseId, setReviseId] = useState<string | null>(null)
  const [bulkOpen, setBulkOpen] = useState(false)
  const [componentDialog, setComponentDialog] = useState<SalaryComponentDto | 'new' | null>(null)

  const rowFor = (employeeId: string) => filters.allRows.find((r) => r.employee.id === employeeId)
  const configureRow = configure ? rowFor(configure.employeeId) : undefined
  const reviseRow = reviseId ? rowFor(reviseId) : undefined

  function done(message: string) {
    setConfigure(null)
    setReviseId(null)
    setBulkOpen(false)
    showToast(message)
    reload()
  }

  function exportCsv() {
    const csv = salaryStructuresCsv(filters.filteredRows)
    downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), 'salary-structures.csv')
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-hrms-navy">Salary Structures</h2>
          <p className="mt-1 text-sm text-hrms-text-secondary">
            {view === 'employees'
              ? 'Build each employee’s salary from components, then revise it when they get an increment.'
              : 'Define the components once, then reuse them in any employee’s salary.'}
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          {view === 'employees' ? (
            <>
              <Button type="button" variant="outline" onClick={() => setBulkOpen(true)}>
                Bulk revise
              </Button>
              <Button type="button" variant="outline" className="gap-1.5" onClick={exportCsv}>
                <Download className="h-4 w-4" aria-hidden />
                Export
              </Button>
            </>
          ) : canManageComponents ? (
            <Button type="button" className="gap-1.5" onClick={() => setComponentDialog('new')}>
              <Plus className="h-4 w-4" aria-hidden />
              Add component
            </Button>
          ) : null}
        </div>
      </div>

      <div role="tablist" aria-label="Salary structures views" className="inline-flex rounded-xl bg-hrms-muted-bg p-1">
        {(
          [
            ['employees', 'Employees'],
            ['components', 'Salary components'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={view === id}
            onClick={() => setView(id)}
            className={cn(
              'rounded-lg px-4 py-1.5 text-sm font-semibold focus-visible:ring-2 focus-visible:ring-hrms-focus',
              view === id ? 'bg-white text-emerald-800 shadow-sm' : 'text-hrms-text-secondary hover:text-hrms-navy',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {view === 'employees' ? (
        <SalaryStructuresTable
          filters={filters}
          selectedEmployeeId={configure?.employeeId ?? reviseId}
          onSetSalary={(employeeId) => setConfigure({ employeeId, mode: 'new' })}
          onEdit={(employeeId) => setConfigure({ employeeId, mode: 'edit' })}
          onRevise={setReviseId}
        />
      ) : (
        <SalaryComponentsMasterTab
          canManage={canManageComponents}
          onEdit={setComponentDialog}
          onMessage={showToast}
        />
      )}

      {configure && configureRow ? (
        <ConfigureStructureDialog
          key={`${configure.employeeId}-${configure.mode}`}
          employee={configureRow.employee}
          structure={configureRow.structure}
          mode={configure.mode}
          initialTab={configure.tab}
          preset={configure.preset}
          onClose={() => setConfigure(null)}
          onSaved={done}
          onRevise={() => {
            setConfigure(null)
            setReviseId(configure.employeeId)
          }}
        />
      ) : null}

      {reviseRow?.structure ? (
        <ReviseSalaryDialog
          structure={reviseRow.structure}
          employee={reviseRow.employee}
          onClose={() => setReviseId(null)}
          onSaved={done}
          onEditManually={(preset) => {
            setReviseId(null)
            setConfigure({ employeeId: reviseRow.employee.id, mode: 'version', preset })
          }}
        />
      ) : null}

      {bulkOpen ? (
        <BulkReviseDialog rows={filters.allRows} onClose={() => setBulkOpen(false)} onDone={done} />
      ) : null}

      {componentDialog ? (
        <SalaryComponentDialog
          component={componentDialog === 'new' ? null : componentDialog}
          onClose={() => setComponentDialog(null)}
          onSaved={(message) => {
            setComponentDialog(null)
            showToast(message)
          }}
        />
      ) : null}
    </div>
  )
}

/**
 * Employee list for salary structure configuration.
 * Click a row to open StructureDetailPanel (existing or new draft).
 */

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'

import { PAYROLL_DEPARTMENTS } from '../../constants/departments'
import { formatCurrency } from '../../utils/formatCurrency'
import { formatDate } from '../../utils/formatDate'
import type { useSalaryStructuresFilters } from '../../hooks/useSalaryStructuresFilters'
import { PayrollTableFilters } from '../shared/PayrollTableFilters'
import { PayrollTableColGroup } from '../shared/PayrollTableColGroup'
import {
  PAYROLL_TABLE_CLASS,
  PAYROLL_TABLE_WIDTHS,
  payrollTdClass,
  payrollThClass,
  payrollTheadClass,
  payrollTrClass,
} from '../shared/payrollTableLayout'

type SalaryStructuresTableProps = {
  filters: ReturnType<typeof useSalaryStructuresFilters>
  selectedEmployeeId: string | null
  onSelect: (employeeId: string) => void
}

export function SalaryStructuresTable({
  filters,
  selectedEmployeeId,
  onSelect,
}: SalaryStructuresTableProps) {
  return (
    <Card>
      <CardHeader className="gap-3 border-b border-hrms-border pb-4">
        <div>
          <CardTitle className="text-base font-semibold text-hrms-navy">Employees</CardTitle>
          <CardDescription>
            Select an employee to configure their salary structure, PF, ESI, and statutory settings.
          </CardDescription>
        </div>
        <PayrollTableFilters
          searchId="structure-search"
          searchLabel="Search employees"
          searchPlaceholder="Search by name or code"
          searchValue={filters.searchQuery}
          onSearchChange={filters.setSearchQuery}
          extraSelectId="structure-dept"
          extraSelectLabel="Department"
          extraSelectValue={filters.department}
          extraSelectOptions={[
            { value: 'all', label: 'All departments' },
            ...PAYROLL_DEPARTMENTS.map((dept) => ({ value: dept, label: dept })),
          ]}
          onExtraSelectChange={filters.setDepartment}
          showing={filters.filteredRows.length}
          total={filters.allRows.length}
        />
      </CardHeader>
      <CardContent className="overflow-x-auto p-0">
        <table className={PAYROLL_TABLE_CLASS}>
          <PayrollTableColGroup widths={PAYROLL_TABLE_WIDTHS.salaryStructures} />
          <thead className={payrollTheadClass}>
            <tr>
              <th className={payrollThClass('text')}>Code</th>
              <th className={payrollThClass('text')}>Name</th>
              <th className={payrollThClass('text')}>Department</th>
              <th className={payrollThClass('text')}>Status</th>
              <th className={payrollThClass('money')}>Gross</th>
              <th className={payrollThClass('text')}>Effective from</th>
            </tr>
          </thead>
          <tbody>
            {filters.filteredRows.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-hrms-text-secondary">
                  No employees match your filters.
                </td>
              </tr>
            ) : (
              filters.filteredRows.map(({ employee, structure, configured, gross }) => (
                <tr
                  key={employee.id}
                  tabIndex={0}
                  className={cn(
                    'cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-hrms-focus',
                    payrollTrClass,
                    selectedEmployeeId === employee.id && 'bg-hrms-lavender/50',
                  )}
                  onClick={() => onSelect(employee.id)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault()
                      onSelect(employee.id)
                    }
                  }}
                >
                  <td className={payrollTdClass('text', false, 'secondary')}>
                    {employee.employeeCode}
                  </td>
                  <td className={payrollTdClass('text', true, 'name')} title={employee.name}>
                    {employee.name}
                  </td>
                  <td
                    className={payrollTdClass('text', true, 'secondary')}
                    title={employee.department}
                  >
                    {employee.department}
                  </td>
                  <td className={payrollTdClass('text', false, 'secondary')}>
                    <span
                      className={cn(
                        'inline-flex rounded-full px-2 py-0.5 text-xs font-semibold',
                        configured
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-amber-50 text-amber-800',
                      )}
                    >
                      {configured ? 'Configured' : 'Not set'}
                    </span>
                  </td>
                  <td className={payrollTdClass('money', false, 'keyMoney')}>
                    {configured ? formatCurrency(gross) : '—'}
                  </td>
                  <td className={payrollTdClass('text', false, 'secondary')}>
                    {structure ? formatDate(structure.effectiveFrom) : '—'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </CardContent>
    </Card>
  )
}

/**
 * Employee list with CTC, Gross, In-hand and effective date.
 * Employees without a salary get Set salary; configured ones get Edit and Revise.
 */

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'

import { PAYROLL_DEPARTMENTS } from '../../constants/departments'
import type {
  SalaryStructureStatusFilter,
  useSalaryStructuresFilters,
} from '../../hooks/useSalaryStructuresFilters'
import { formatCurrency } from '../../utils/formatCurrency'
import { formatDate } from '../../utils/formatDate'
import { PayrollTableColGroup } from '../shared/PayrollTableColGroup'
import { PayrollTableFilters } from '../shared/PayrollTableFilters'
import {
  PAYROLL_TABLE_CLASS_WIDE,
  PAYROLL_TABLE_WIDTHS,
  payrollTdClass,
  payrollThClass,
  payrollTheadClass,
  payrollTrClass,
} from '../shared/payrollTableLayout'
import { PAYROLL_SECONDARY_BUTTON } from '../shared/payrollUi'

type SalaryStructuresTableProps = {
  filters: ReturnType<typeof useSalaryStructuresFilters>
  selectedEmployeeId: string | null
  onSetSalary: (employeeId: string) => void
  onEdit: (employeeId: string) => void
  onRevise: (employeeId: string) => void
}

const STATUS_OPTIONS: Array<{ value: SalaryStructureStatusFilter; label: string }> = [
  { value: 'all', label: 'All statuses' },
  { value: 'configured', label: 'Configured' },
  { value: 'not_set', label: 'Not set' },
]

export function SalaryStructuresTable({
  filters,
  selectedEmployeeId,
  onSetSalary,
  onEdit,
  onRevise,
}: SalaryStructuresTableProps) {
  return (
    <Card>
      <CardHeader className="gap-3 border-b border-hrms-border pb-4">
        <div>
          <CardTitle className="text-base font-semibold text-hrms-navy">Employees</CardTitle>
          <CardDescription>
            Pick an employee to configure their salary components, or revise it for an increment.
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
          statusId="structure-status"
          statusValue={filters.status}
          statusOptions={STATUS_OPTIONS}
          onStatusChange={(value) => filters.setStatus(value as SalaryStructureStatusFilter)}
          showing={filters.filteredRows.length}
          total={filters.allRows.length}
        />
      </CardHeader>
      <CardContent className="overflow-x-auto p-0">
        <table className={PAYROLL_TABLE_CLASS_WIDE}>
          <PayrollTableColGroup widths={PAYROLL_TABLE_WIDTHS.salaryStructures} />
          <thead className={payrollTheadClass}>
            <tr className="text-xs uppercase tracking-wide">
              <th className={payrollThClass('text')}>Code</th>
              <th className={payrollThClass('text')}>Name</th>
              <th className={payrollThClass('text')}>Department</th>
              <th className={payrollThClass('text')}>Status</th>
              <th className={payrollThClass('money')}>CTC</th>
              <th className={payrollThClass('money')}>Gross</th>
              <th className={payrollThClass('money')}>In-hand</th>
              <th className={payrollThClass('text')}>Effective</th>
              <th className={payrollThClass('actions')}>Action</th>
            </tr>
          </thead>
          <tbody>
            {filters.filteredRows.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-8 text-center text-hrms-text-secondary">
                  No employees match your filters.
                </td>
              </tr>
            ) : (
              filters.filteredRows.map(({ employee, structure, configured, ctc, gross, inHand }) => (
                <tr
                  key={employee.id}
                  className={cn(
                    payrollTrClass,
                    selectedEmployeeId === employee.id && 'bg-emerald-50/60',
                  )}
                >
                  <td className={payrollTdClass('text', false, 'secondary')}>
                    {employee.employeeCode}
                  </td>
                  <td className={cn(payrollTdClass('text', false, 'name'), 'whitespace-normal')}>
                    {employee.name}
                  </td>
                  <td className={payrollTdClass('text', true, 'secondary')} title={employee.department}>
                    {employee.department}
                  </td>
                  <td className={payrollTdClass('text')}>
                    <span
                      className={cn(
                        'inline-flex rounded-full px-2 py-0.5 text-xs font-semibold',
                        configured ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800',
                      )}
                    >
                      {configured ? 'Configured' : 'Not set'}
                    </span>
                  </td>
                  <td className={payrollTdClass('money', false, 'keyMoney')}>
                    {configured ? formatCurrency(ctc) : '—'}
                  </td>
                  <td className={payrollTdClass('money')}>{configured ? formatCurrency(gross) : '—'}</td>
                  <td className={payrollTdClass('money')}>{configured ? formatCurrency(inHand) : '—'}</td>
                  <td className={cn(payrollTdClass('text', false, 'secondary'), 'whitespace-normal')}>
                    {structure ? formatDate(structure.effectiveFrom) : '—'}
                    {structure?.nextRevision ? (
                      <span className="mt-0.5 block text-[11px] font-medium text-sky-700">
                        {formatCurrency(structure.nextRevision.monthlyCtc)} from{' '}
                        {formatDate(structure.nextRevision.effectiveFrom)}
                      </span>
                    ) : null}
                  </td>
                  <td className={payrollTdClass('actions')}>
                    {configured ? (
                      <div className="flex justify-end gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => onEdit(employee.id)}
                        >
                          Edit
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className={PAYROLL_SECONDARY_BUTTON}
                          onClick={() => onRevise(employee.id)}
                        >
                          Revise
                        </Button>
                      </div>
                    ) : (
                      <Button type="button" size="sm" onClick={() => onSetSalary(employee.id)}>
                        Set salary
                      </Button>
                    )}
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

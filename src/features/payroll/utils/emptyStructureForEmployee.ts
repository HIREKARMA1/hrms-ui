/**
 * Draft salary structure for an employee who does not yet have one configured.
 */

import type { PayrollEmployee } from '../types/payroll'
import type { SalaryStructure } from '../types/salaryStructure'

export function emptyStructureForEmployee(employee: PayrollEmployee): SalaryStructure {
  const today = new Date().toISOString().slice(0, 10)
  return {
    id: `new-${employee.id}`,
    employeeId: employee.id,
    employeeCode: employee.employeeCode,
    employeeName: employee.name,
    department: employee.department,
    componentValues: {
      basic: 0,
      hra: 0,
      conveyance: 0,
      special: 0,
      other: 0,
    },
    flags: {
      pfApplicable: true,
      esiApplicable: true,
      professionalTaxApplicable: true,
    },
    defaultPayCycleDay: 20,
    effectiveFrom: employee.joiningDate || today,
    revisionCount: 0,
  }
}

import type { SalaryStructureEmployeeRow } from '../hooks/useSalaryStructuresFilters'

function cell(value: string | number) {
  const text = String(value)
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

export function salaryStructuresCsv(rows: SalaryStructureEmployeeRow[]): string {
  const header = ['Code', 'Name', 'Department', 'Status', 'CTC', 'Gross', 'In-hand', 'Effective from']
  const lines = rows.map((r) =>
    [
      r.employee.employeeCode,
      r.employee.name,
      r.employee.department,
      r.configured ? 'Configured' : 'Not set',
      r.configured ? r.ctc : '',
      r.configured ? r.gross : '',
      r.configured ? r.inHand : '',
      r.structure?.effectiveFrom ?? '',
    ]
      .map(cell)
      .join(','),
  )
  return [header.join(','), ...lines].join('\n')
}

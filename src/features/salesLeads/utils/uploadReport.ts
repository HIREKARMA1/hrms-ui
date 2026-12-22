import type { UploadBatchDetail, UploadRowResult } from '../api/salesLeadsApi.types'
import { csvCell } from './salesLeadFormat'

type ReportRow = {
  rowNumber: number
  status: string
  fullName?: string | null
  phone?: string | null
  email?: string | null
  errors: string[]
  warnings: string[]
  duplicate?: UploadRowResult['duplicate'] | null
}

function duplicateOf(duplicate: ReportRow['duplicate']): string {
  if (!duplicate) return ''
  if (duplicate.kind === 'file') return `Row ${duplicate.rowNumber} in this file`
  return `${duplicate.fullName ?? 'Existing lead'}${
    duplicate.assignedEmployeeName ? ` (owner: ${duplicate.assignedEmployeeName})` : ''
  }`
}

function toCsv(rows: ReportRow[]): Blob {
  const header = ['Row', 'Status', 'Name', 'Contact No', 'Email', 'Errors', 'Warnings', 'Duplicate of']
  const lines = rows.map((row) =>
    [
      row.rowNumber,
      row.status,
      row.fullName,
      row.phone,
      row.email,
      row.errors.join('; '),
      row.warnings.join('; '),
      duplicateOf(row.duplicate),
    ]
      .map(csvCell)
      .join(','),
  )
  return new Blob([`\uFEFF${[header.join(','), ...lines].join('\r\n')}\r\n`], {
    type: 'text/csv;charset=utf-8',
  })
}

export function uploadRowsReportCsv(rows: UploadRowResult[]): Blob {
  return toCsv(
    rows.map((row) => ({
      rowNumber: row.rowNumber,
      status: row.status,
      fullName: row.data.fullName,
      phone: row.data.phone,
      email: row.data.email,
      errors: row.errors,
      warnings: row.warnings,
      duplicate: row.duplicate,
    })),
  )
}

export function batchReportCsv(batch: UploadBatchDetail): Blob {
  return toCsv(batch.errorReport)
}

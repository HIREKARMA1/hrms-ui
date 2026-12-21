import type { EmployeeRecord } from '../api/employeeMappers'

export type EmployeeDirectorySort = 'name-asc' | 'name-desc' | 'created-desc' | 'created-asc'

/** Matches the server's fixed `orderBy: { createdAt: 'desc' }` for list and search. */
export const DEFAULT_EMPLOYEE_DIRECTORY_SORT: EmployeeDirectorySort = 'created-desc'

export const EMPLOYEE_DIRECTORY_SORT_OPTIONS: Array<{
  value: EmployeeDirectorySort
  label: string
}> = [
  { value: 'name-asc', label: 'A–Z' },
  { value: 'name-desc', label: '1–9 (Z–A)' },
  { value: 'created-desc', label: 'Latest Created' },
  { value: 'created-asc', label: 'Last Created' },
]

export function isEmployeeDirectorySort(value: string): value is EmployeeDirectorySort {
  return EMPLOYEE_DIRECTORY_SORT_OPTIONS.some((option) => option.value === value)
}

const nameCollator = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true })

function displayName(record: EmployeeRecord): string {
  return `${record.profile.firstName} ${record.profile.lastName}`.trim()
}

function createdTime(record: EmployeeRecord): number {
  const time = Date.parse(record.server.createdAt)
  return Number.isNaN(time) ? 0 : time
}

export function sortEmployeeRecords(
  records: readonly EmployeeRecord[],
  sort: EmployeeDirectorySort,
): EmployeeRecord[] {
  const direction = sort === 'name-desc' || sort === 'created-desc' ? -1 : 1
  const byName = sort === 'name-asc' || sort === 'name-desc'
  return [...records].sort((a, b) => {
    const primary = byName
      ? nameCollator.compare(displayName(a), displayName(b))
      : createdTime(a) - createdTime(b)
    if (primary !== 0) return primary * direction
    return nameCollator.compare(a.profile.employeeCode, b.profile.employeeCode) * direction
  })
}

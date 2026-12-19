import type { WorksheetCellState } from '../api/worksheetsApi.types'

export const CELL_STATE_LABEL: Record<WorksheetCellState, string> = {
  SUBMITTED: 'Submitted',
  DRAFT: 'Draft',
  MISSING: 'Missing',
  PENDING: 'Not submitted yet',
  OFF: 'Weekly off / holiday',
  LEAVE: 'On leave',
  NOT_JOINED: 'Not joined yet',
  FUTURE: '',
}

export function employeeDisplayName(employee: { firstName: string; lastName: string }) {
  return `${employee.firstName} ${employee.lastName}`.trim()
}

export function formatRequestDateTime(value: string | null | undefined) {
  if (!value) return '—'
  return new Date(value).toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function formatRequestDay(date: string) {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(y!, (m ?? 1) - 1, d ?? 1).toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })
}

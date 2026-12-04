/** Palette for call-status chips and funnel bars on Leads Overview. */
export const LEADS_CALL_STATUS_PALETTE = [
  '#0F766E',
  '#2563EB',
  '#7C3AED',
  '#D97706',
  '#DC2626',
  '#0891B2',
  '#4F46E5',
  '#059669',
  '#DB2777',
  '#65A30D',
  '#EA580C',
  '#0284C7',
] as const

export function leadsCallStatusColor(key: string, index = 0): string {
  if (!key || key === 'Unset') return '#98A2B3'
  let hash = 0
  for (let i = 0; i < key.length; i += 1) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0
  }
  return LEADS_CALL_STATUS_PALETTE[(hash + index) % LEADS_CALL_STATUS_PALETTE.length]
}

export function leadsOverviewStageChipBg(color: string): string {
  return `${color}26`
}

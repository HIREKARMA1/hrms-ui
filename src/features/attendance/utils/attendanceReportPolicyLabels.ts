const POLICY_LABELS: Record<string, string> = {
  officeStart: 'Office start',
  lateAfter: 'Late after',
  halfDayArrivalAfter: 'Half day after',
  earlyLeaveFrom: 'Early leave from',
  officeEnd: 'Office end',
  halfDayFirstHalfEnd: 'Half day (1st half ends)',
  halfDaySecondHalfLatestIn: 'Half day (2nd half latest in)',
  overtimeStart: 'Overtime from',
  punchDebounceSeconds: 'Punch debounce (sec)',
}

/** Lunch/tea policy keys are retained in the API for compatibility but no longer drive reports. */
const HIDDEN_POLICY_KEYS = new Set([
  'lunchStart',
  'lunchEnd',
  'lunchWindowStart',
  'lunchWindowEnd',
  'lunchMaxMinutes',
  'teaEarliest',
  'teaStandardMinutes',
  'teaMaxMinutes',
])

export function formatPolicyKey(key: string): string {
  return POLICY_LABELS[key] ?? key.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase())
}

export function policyEntries(
  policy?: Record<string, string | number | boolean>,
): [string, string][] {
  if (!policy) return []
  return Object.entries(policy)
    .filter(([key]) => !HIDDEN_POLICY_KEYS.has(key))
    .map(([key, value]) => [formatPolicyKey(key), String(value)])
}

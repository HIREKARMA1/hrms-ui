/** Values that look like a TimeWatch punch UserID, not a device code. */
export function looksLikePunchUserId(deviceId: string): boolean {
  const trimmed = deviceId.trim()
  if (!trimmed) return false
  return /^\d{1,6}$/.test(trimmed)
}

export function punchIdWarning(deviceId: string): string | null {
  if (!looksLikePunchUserId(deviceId)) return null
  return 'This looks like an employee punch ID (e.g. 45 or 61), not a biometric device code. Pick a registered device or enter the full device code (often starts with letters).'
}

export function deviceCodeNotInListMessage(deviceId: string): string {
  return `“${deviceId}” is not in the list of registered biometric devices. Pick from the dropdown or register the device under Attendance → Settings.`
}
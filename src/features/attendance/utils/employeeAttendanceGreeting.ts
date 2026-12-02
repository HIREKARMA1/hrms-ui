/**
 * Time-of-day greeting for the employee My Attendance portal.
 */

export function employeeAttendanceGreeting(displayName: string, now = new Date()): string {
  const hour = now.getHours()
  const part = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  const first =
    displayName.split(/\s+/)[0]?.replace(/\(.*\)/, '').trim() ||
    displayName.trim() ||
    'there'
  return `${part}, ${first}`
}

export function employeeAttendanceGreetingFirstName(displayName: string): string {
  return displayName.split(/\s+/)[0]?.replace(/\(.*\)/, '').trim() || displayName.trim() || 'there'
}

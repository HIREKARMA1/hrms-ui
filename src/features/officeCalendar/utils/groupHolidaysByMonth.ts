import type { OfficeHoliday } from '../types/officeCalendar'

export type HolidayMonthGroup = {
  key: string
  label: string
  holidays: OfficeHoliday[]
}

export function groupHolidaysByMonth(holidays: OfficeHoliday[]): HolidayMonthGroup[] {
  const groups = new Map<string, HolidayMonthGroup>()

  for (const holiday of holidays) {
    const parsed = new Date(`${holiday.date.slice(0, 10)}T12:00:00`)
    if (Number.isNaN(parsed.getTime())) continue
    const key = `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, '0')}`
    const existing = groups.get(key)
    if (existing) {
      existing.holidays.push(holiday)
      continue
    }
    groups.set(key, {
      key,
      label: parsed.toLocaleDateString(undefined, { month: 'long' }),
      holidays: [holiday],
    })
  }

  return [...groups.values()].sort((a, b) => a.key.localeCompare(b.key))
}

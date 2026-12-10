/** Inclusive UTC date range as YYYY-MM-DD strings (matches API date-only format). */
export function enumerateInclusiveDateRange(start: string, end: string): string[] {
  const startDay = start.slice(0, 10)
  const endDay = end.slice(0, 10)
  if (!startDay || !endDay || endDay < startDay) {
    return []
  }

  const out: string[] = []
  let cursor = new Date(`${startDay}T00:00:00.000Z`)
  const endDate = new Date(`${endDay}T00:00:00.000Z`)

  while (cursor.getTime() <= endDate.getTime()) {
    out.push(cursor.toISOString().slice(0, 10))
    cursor = new Date(cursor.getTime() + 86_400_000)
  }

  return out
}

export function officeHolidayEndDate(input: { date: string; endDate?: string }): string {
  const start = input.date.slice(0, 10)
  const end = (input.endDate ?? input.date).slice(0, 10)
  return end || start
}
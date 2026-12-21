/** YYYY-MM-DD of a local date. */
export function toDateInputValue(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** First day of the current month, local. */
export function startOfThisMonth(now = new Date()): string {
  return toDateInputValue(new Date(now.getFullYear(), now.getMonth(), 1))
}

/** "Mon, 21 Dec" style label for a YYYY-MM-DD date. */
export function formatActivityDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number)
  if (!y || !m || !d) return isoDate
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })
}

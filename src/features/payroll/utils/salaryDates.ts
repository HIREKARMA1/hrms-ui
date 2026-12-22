function iso(year: number, monthIndex: number, day: number) {
  const d = new Date(Date.UTC(year, monthIndex, day))
  return d.toISOString().slice(0, 10)
}

/** First day of the current month, as YYYY-MM-DD. */
export function firstOfThisMonth(now = new Date()) {
  return iso(now.getFullYear(), now.getMonth(), 1)
}

/** First day of next month, as YYYY-MM-DD (the usual increment date). */
export function firstOfNextMonth(now = new Date()) {
  return iso(now.getFullYear(), now.getMonth() + 1, 1)
}

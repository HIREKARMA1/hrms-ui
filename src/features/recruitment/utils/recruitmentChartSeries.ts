import { asRecord, readNumber, readString } from '../api/recruitmentApiNormalize'

export type LabeledCount = { name: string; value: number }

/** Legacy flat arrays or Swagger blocks: `{ empty?, points? | items? }`. */
function chartSeriesEntries(value: unknown): unknown[] {
  if (value === undefined || value === null) return []
  if (Array.isArray(value)) return value
  const block = asRecord(value)
  if (!block) return []
  if (block.empty === true) return []
  const nested = block.points ?? block.items ?? block.stages
  return Array.isArray(nested) ? nested : []
}

export function monthlyApplicationsFromRaw(raw: Record<string, unknown>): LabeledCount[] {
  const charts = asRecord(raw.charts)
  const series =
    chartSeriesEntries(charts?.applicationsByMonth).length > 0
      ? chartSeriesEntries(charts?.applicationsByMonth)
      : chartSeriesEntries(charts?.monthlyApplications).length > 0
        ? chartSeriesEntries(charts?.monthlyApplications)
        : chartSeriesEntries(charts?.applicationTrend)

  const rows: LabeledCount[] = []
  for (const entry of series) {
    const row = asRecord(entry)
    if (!row) continue
    const name =
      readString(row.month) ??
      readString(row.label) ??
      readString(row.period) ??
      ''
    const value = readNumber(row.applications) ?? readNumber(row.count) ?? readNumber(row.value)
    if (!name || value === null) continue
    rows.push({ name, value })
  }
  return rows
}

export function hiringTrendFromRaw(raw: Record<string, unknown>): Array<{ month: string; offers: number; hired: number }> {
  const charts = asRecord(raw.charts)
  const fromHiring = chartSeriesEntries(charts?.hiringTrend)
  const series =
    fromHiring.length > 0 ? fromHiring : chartSeriesEntries(charts?.offersVsHires)
  const rows: Array<{ month: string; offers: number; hired: number }> = []
  for (const entry of series) {
    const row = asRecord(entry)
    if (!row) continue
    const month = readString(row.month) ?? readString(row.label) ?? ''
    const offers = readNumber(row.offers) ?? readNumber(row.offersReleased) ?? 0
    const hired =
      readNumber(row.hired) ??
      readNumber(row.joined) ??
      readNumber(row.hires) ??
      0
    if (!month) continue
    rows.push({ month, offers, hired })
  }
  return rows
}

export function candidateSourcesFromRaw(raw: Record<string, unknown>): LabeledCount[] {
  const charts = asRecord(raw.charts)
  const fromSources = chartSeriesEntries(charts?.candidateSources)
  const series =
    fromSources.length > 0 ? fromSources : chartSeriesEntries(charts?.sourceDistribution)
  const rows: LabeledCount[] = []
  for (const entry of series) {
    const row = asRecord(entry)
    if (!row) continue
    const name = readString(row.name) ?? readString(row.source) ?? readString(row.label) ?? ''
    const value = readNumber(row.value) ?? readNumber(row.count) ?? readNumber(row.candidates)
    if (!name || value === null) continue
    rows.push({ name, value })
  }
  return rows
}
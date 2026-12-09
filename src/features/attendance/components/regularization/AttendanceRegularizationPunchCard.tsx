/**
 * Punch-in summary for the selected attendance date (mobile nested / desktop side card).
 */
import { format, isValid, parse } from 'date-fns'

import type {
  AttendanceDayRecord,
  AttendanceReportDayPunch,
} from '../../types/api/attendanceReport.types'
import { formatAttendanceTime } from '../../utils/attendanceReportDisplay'
import { cn } from '@/lib/utils'

type Props = {
  day?: AttendanceDayRecord | null
  attendanceDate?: string
  loading?: boolean
  /** Desktop side panel vs nested mobile block. */
  variant?: 'panel' | 'nested'
  className?: string
}

function formatPunchClock(value?: string | null): string {
  if (!value) return '—'
  const trimmed = value.trim()
  const wallClock = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(trimmed)
  if (wallClock) {
    const hour = Number(wallClock[1])
    const minute = wallClock[2]
    if (hour >= 0 && hour <= 23) {
      const period = hour >= 12 ? 'PM' : 'AM'
      const h12 = hour % 12 === 0 ? 12 : hour % 12
      return `${h12.toString().padStart(2, '0')}:${minute} ${period}`
    }
  }
  const parsed = new Date(value)
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true })
  }
  return formatAttendanceTime(value)
}

function formatPanelDate(iso?: string): string {
  if (!iso) return ''
  const parsed = parse(iso, 'yyyy-MM-dd', new Date())
  if (!isValid(parsed)) return iso
  return format(parsed, 'd MMM yyyy')
}

function isInPunch(type?: string | null): boolean {
  const key = (type ?? '').trim().toUpperCase()
  return key === 'IN' || key === 'CHECK_IN' || key === 'CHECKIN'
}

function isOutPunch(type?: string | null): boolean {
  const key = (type ?? '').trim().toUpperCase()
  return key === 'OUT' || key === 'CHECK_OUT' || key === 'CHECKOUT'
}

type PunchPair = {
  inPunch?: AttendanceReportDayPunch
  outPunch?: AttendanceReportDayPunch
}

function pairPunches(punches: AttendanceReportDayPunch[]): PunchPair[] {
  const pairs: PunchPair[] = []
  let open: PunchPair | null = null

  for (const punch of punches) {
    if (isInPunch(punch.punchType)) {
      if (open) pairs.push(open)
      open = { inPunch: punch }
    } else if (isOutPunch(punch.punchType)) {
      if (open && !open.outPunch) {
        open.outPunch = punch
        pairs.push(open)
        open = null
      } else {
        pairs.push({ outPunch: punch })
      }
    } else if (open) {
      open.outPunch = punch
      pairs.push(open)
      open = null
    } else {
      pairs.push({ inPunch: punch })
    }
  }
  if (open) pairs.push(open)
  return pairs
}

function statusBadgeClass(status?: string): string {
  const key = (status ?? '').trim().toUpperCase()
  if (key === 'PRESENT' || key === 'IN_PROGRESS') return 'bg-emerald-50 text-emerald-700'
  if (key === 'ABSENT') return 'bg-rose-50 text-rose-700'
  if (key === 'HALF_DAY' || key === 'LATE' || key === 'EARLY_LEAVE') return 'bg-amber-50 text-amber-800'
  return 'bg-muted-bg text-text-secondary'
}

function PunchChip({
  kind,
  time,
  verifyMode,
}: {
  kind: 'IN' | 'OUT' | 'PUNCH'
  time?: string | null
  verifyMode?: string | null
}) {
  const color =
    kind === 'IN' ? 'text-emerald-600' : kind === 'OUT' ? 'text-rose-600' : 'text-navy'
  return (
    <div className="min-w-0">
      <p className={cn('text-sm font-semibold', color)}>
        {kind} <span className="font-medium text-navy">{formatPunchClock(time)}</span>
      </p>
      {verifyMode ? <p className="text-[11px] text-text-secondary">{verifyMode}</p> : null}
    </div>
  )
}

export function AttendanceRegularizationPunchCard({
  day,
  attendanceDate,
  loading = false,
  variant = 'panel',
  className,
}: Props) {
  const punches = day?.punches ?? []
  const pairs = punches.length ? pairPunches(punches) : []
  const titleDate = formatPanelDate(day?.date ?? attendanceDate)
  const status = day?.status?.trim() || null

  const body = (
    <>
      {loading ? (
        <p className="text-sm text-text-secondary">Loading punch data…</p>
      ) : !day ? (
        <p className="text-sm text-text-secondary">
          {attendanceDate
            ? 'No attendance report for this date yet.'
            : 'Select an attendance date to view punches.'}
        </p>
      ) : (
        <>
          {variant === 'nested' ? (
            <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-text-secondary">
              <span>
                First in:{' '}
                <span className="font-medium text-navy">{formatPunchClock(day.checkIn)}</span>
              </span>
              <span>
                Last out:{' '}
                <span className="font-medium text-navy">{formatPunchClock(day.checkOut)}</span>
              </span>
              {status ? (
                <span>
                  Status:{' '}
                  <span
                    className={cn(
                      'rounded-full px-2 py-0.5 text-[11px] font-semibold',
                      statusBadgeClass(status),
                    )}
                  >
                    {status}
                  </span>
                </span>
              ) : null}
            </div>
          ) : (
            <div className="mb-4 grid grid-cols-3 gap-2">
              <div className="rounded-xl bg-muted-bg/70 px-3 py-2.5">
                <p className="text-[11px] text-text-secondary">First in</p>
                <p className="mt-0.5 text-sm font-semibold text-navy">
                  {formatPunchClock(day.checkIn)}
                </p>
              </div>
              <div className="rounded-xl bg-muted-bg/70 px-3 py-2.5">
                <p className="text-[11px] text-text-secondary">Last out</p>
                <p className="mt-0.5 text-sm font-semibold text-navy">
                  {formatPunchClock(day.checkOut)}
                </p>
              </div>
              <div className="rounded-xl bg-muted-bg/70 px-3 py-2.5">
                <p className="text-[11px] text-text-secondary">Punches</p>
                <p className="mt-0.5 text-sm font-semibold text-navy">{punches.length}</p>
              </div>
            </div>
          )}

          {pairs.length > 0 ? (
            <ul className="space-y-2.5">
              {pairs.map((pair, index) => {
                const inKind = pair.inPunch
                  ? isInPunch(pair.inPunch.punchType)
                    ? 'IN'
                    : isOutPunch(pair.inPunch.punchType)
                      ? 'OUT'
                      : 'PUNCH'
                  : null
                const outKind = pair.outPunch
                  ? isOutPunch(pair.outPunch.punchType)
                    ? 'OUT'
                    : isInPunch(pair.outPunch.punchType)
                      ? 'IN'
                      : 'PUNCH'
                  : null
                return (
                  <li
                    key={`${pair.inPunch?.punchTime ?? ''}-${pair.outPunch?.punchTime ?? ''}-${index}`}
                    className="flex items-start gap-3 text-sm"
                  >
                    <span className="mt-0.5 w-4 shrink-0 text-xs font-medium text-text-secondary">
                      {index + 1}
                    </span>
                    <div className="grid min-w-0 flex-1 grid-cols-2 gap-3">
                      {pair.inPunch ? (
                        <PunchChip
                          kind={inKind ?? 'PUNCH'}
                          time={pair.inPunch.punchTime}
                          verifyMode={pair.inPunch.verifyMode}
                        />
                      ) : (
                        <span className="text-xs text-text-secondary">—</span>
                      )}
                      {pair.outPunch ? (
                        <PunchChip
                          kind={outKind ?? 'PUNCH'}
                          time={pair.outPunch.punchTime}
                          verifyMode={pair.outPunch.verifyMode}
                        />
                      ) : (
                        <span className="text-xs text-text-secondary">—</span>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="text-xs text-text-secondary">No punches were returned for this date.</p>
          )}
        </>
      )}
    </>
  )

  if (variant === 'nested') {
    return (
      <section
        className={cn('rounded-xl border border-border-soft bg-muted-bg/40 p-4', className)}
        aria-label="Punch-in data"
      >
        <h3 className="mb-2 text-sm font-semibold text-navy">Punch-in data for this date</h3>
        {body}
      </section>
    )
  }

  return (
    <section
      className={cn(
        'flex h-full flex-col rounded-2xl border border-border-soft bg-white p-5 shadow-sm',
        className,
      )}
      aria-label="Punch-in data"
    >
      <header className="mb-4 flex items-start justify-between gap-3">
        <h3 className="text-base font-semibold text-navy">
          Punch-in data{titleDate ? ` for ${titleDate}` : ''}
        </h3>
        {status ? (
          <span
            className={cn(
              'shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold',
              statusBadgeClass(status),
            )}
          >
            {status}
          </span>
        ) : null}
      </header>
      {body}
    </section>
  )
}

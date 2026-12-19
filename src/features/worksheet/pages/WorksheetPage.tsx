import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { Loader2, Plus, Send } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import {
  getWorksheetErrorMessage,
  useCancelWorksheetEditRequestMutation,
  useGetMyWorksheetDayQuery,
  useGetWorksheetSettingsQuery,
  useListMyWorksheetDaysQuery,
  usePatchMyWorksheetDayMutation,
  useSubmitMyWorksheetDayMutation,
} from '../api/worksheetsApi'
import type {
  WorksheetDay,
  WorksheetMyEditRequestBrief,
  WorksheetSlot,
} from '../api/worksheetsApi.types'
import { WorksheetAddUpdateDialog } from '../components/WorksheetAddUpdateDialog'
import { WorksheetDeadlineBanner } from '../components/WorksheetDeadlineBanner'
import { WorksheetRequestEditDialog } from '../components/WorksheetRequestEditDialog'
import { WorksheetEodSuccessDialog } from '../components/WorksheetEodSuccessDialog'
import { WorksheetSubmitEodDialog } from '../components/WorksheetSubmitEodDialog'
import { WorksheetDayStatusBadge } from '../components/WorksheetStatusBadge'
import { WorksheetSlotTimeline } from '../components/WorksheetSlotTimeline'
import { WorksheetTimeTaskTable } from '../components/WorksheetTimeTaskTable'
import { WorksheetWeekStrip, type WorksheetDayMarker } from '../components/WorksheetWeekStrip'
import {
  addDays,
  formatDurationMinutes,
  formatHistoryDayLabel,
  monthRange,
  parseDateInput,
  startOfWeekMonday,
  toDateInputValue,
} from '../utils/worksheetTime'

function worksheetBasePath(pathname: string) {
  if (pathname.startsWith('/superadmin')) return '/superadmin/worksheet'
  if (pathname.startsWith('/hradmin')) return '/hradmin/worksheet'
  if (pathname.startsWith('/manager')) return '/manager/worksheet'
  return '/employee/worksheet'
}

/** Off-day and deadline markers for dates whose EOD isn't submitted. */
function buildDayMarkers(
  range: { from: string; to: string },
  days: WorksheetDay[],
  requests: WorksheetMyEditRequestBrief[],
  today: string,
  offDays: Array<{ date: string }>,
): Record<string, WorksheetDayMarker> {
  const submitted = new Set(days.filter((day) => day.status === 'SUBMITTED').map((day) => day.workDate))
  const off = new Set(offDays.map((day) => day.date))
  const latest = new Map<string, WorksheetMyEditRequestBrief>()
  for (const request of requests) {
    const current = latest.get(request.workDate)
    if (!current || request.createdAt > current.createdAt) latest.set(request.workDate, request)
  }
  const markers: Record<string, WorksheetDayMarker> = {}
  const end = parseDateInput(range.to)
  for (let cursor = parseDateInput(range.from); cursor <= end; cursor = addDays(cursor, 1)) {
    const date = toDateInputValue(cursor)
    if (submitted.has(date)) continue
    const request = latest.get(date)
    if (off.has(date) && !request) {
      markers[date] = 'OFF'
      continue
    }
    if (date >= today) continue
    markers[date] =
      request?.status === 'PENDING' ? 'PENDING' : request?.status === 'APPROVED' ? 'OPEN' : 'LOCKED'
  }
  return markers
}

function worksheetDayHasWork(day: { slots: WorksheetSlot[] }): boolean {
  return day.slots.some(
    (slot) => slot.kind === 'WORK' && slot.itemStatus !== 'EMPTY',
  )
}

export function WorksheetPage() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const basePath = worksheetBasePath(pathname)
  const today = toDateInputValue(new Date())
  const selectedDate = searchParams.get('date') || today
  const tab = searchParams.get('tab') === 'history' ? 'history' : 'today'

  const [summaryDraft, setSummaryDraft] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [submitConfirmOpen, setSubmitConfirmOpen] = useState(false)
  const [submitSuccessOpen, setSubmitSuccessOpen] = useState(false)
  const [submitSuccessMinutes, setSubmitSuccessMinutes] = useState(0)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [editorOpen, setEditorOpen] = useState(false)
  const [editingSlot, setEditingSlot] = useState<WorksheetSlot | null>(null)
  const [defaultStartMinutes, setDefaultStartMinutes] = useState<number | undefined>()
  const [historyMonth, setHistoryMonth] = useState(() => {
    const d = parseDateInput(selectedDate)
    return { year: d.getFullYear(), month: d.getMonth() }
  })

  const weekStart = startOfWeekMonday(parseDateInput(selectedDate))
  const weekFrom = toDateInputValue(weekStart)
  const weekTo = toDateInputValue(addDays(weekStart, 6))
  const historyBounds = monthRange(historyMonth.year, historyMonth.month)

  const { data: settings } = useGetWorksheetSettingsQuery()
  const {
    data: day,
    isLoading: dayLoading,
    isError: dayError,
    error: dayErr,
    refetch: refetchDay,
  } = useGetMyWorksheetDayQuery(selectedDate, { skip: tab !== 'today' })
  const { data: weekData } = useListMyWorksheetDaysQuery(
    { from: weekFrom, to: weekTo },
    { skip: tab !== 'today' },
  )
  const {
    data: historyData,
    isLoading: historyLoading,
    isFetching: historyFetching,
    isError: historyError,
    error: historyErr,
    refetch: refetchHistory,
  } = useListMyWorksheetDaysQuery(historyBounds, { skip: tab !== 'history' })

  const [patchDay, patchState] = usePatchMyWorksheetDayMutation()
  const [submitDay, submitState] = useSubmitMyWorksheetDayMutation()
  const [cancelRequest, cancelState] = useCancelWorksheetEditRequestMutation()
  const [requestDate, setRequestDate] = useState<string | null>(null)

  const access = day?.workDate === selectedDate ? day.access : undefined
  const readOnly = access ? !access.editable : day?.status === 'SUBMITTED'

  const dayMarkers = useMemo(
    () =>
      weekData
        ? buildDayMarkers(
            { from: weekFrom, to: weekTo },
            weekData.items,
            weekData.editRequests ?? [],
            today,
            weekData.offDays ?? [],
          )
        : {},
    [weekData, weekFrom, weekTo, today],
  )
  const historyMarkers = useMemo(
    () =>
      historyData
        ? buildDayMarkers(
            historyBounds,
            historyData.items,
            historyData.editRequests ?? [],
            today,
            historyData.offDays ?? [],
          )
        : {},
    [historyData, historyBounds, today],
  )

  const handleCancelRequest = async (id: string) => {
    try {
      await cancelRequest({ id, date: selectedDate }).unwrap()
      setNotice('Edit request cancelled')
    } catch (error) {
      setNotice(getWorksheetErrorMessage(error, 'Could not cancel the request'))
    }
  }

  const loggedByDate = useMemo(() => {
    const map: Record<string, number> = {}
    for (const item of weekData?.items ?? []) {
      map[item.workDate] = item.filledMinutes
    }
    if (day && day.workDate === selectedDate) {
      map[day.workDate] = day.filledMinutes
    }
    return map
  }, [weekData?.items, day, selectedDate])

  const summaryValue = summaryDraft ?? day?.summary ?? ''
  const targetMinutes = settings?.targetMinutes ?? 480
  const filledMinutes = day?.filledMinutes ?? 0
  const remainingMinutes = Math.max(targetMinutes - filledMinutes, 0)
  const progressPct = Math.min(
    100,
    Math.round((filledMinutes / Math.max(targetMinutes, 1)) * 100),
  )

  const nextStartMinutes = useMemo(() => {
    const work = (day?.slots ?? [])
      .filter((slot) => slot.kind === 'WORK')
      .sort((a, b) => b.endMinutes - a.endMinutes)
    return work[0]?.endMinutes ?? settings?.workdayStartMinutes ?? 600
  }, [day?.slots, settings?.workdayStartMinutes])

  const historyCards = useMemo(() => {
    const items = historyData?.items ?? []
    const byDate = new Map(items.map((item) => [item.workDate, item]))
    const cards: Array<{
      date: string
      label: string
      status: 'DRAFT' | 'SUBMITTED' | 'MISSING'
      minutes: number
      source: 'api' | 'missing'
    }> = []

    const start = parseDateInput(historyBounds.from)
    const end = parseDateInput(historyBounds.to)
    const todayDate = parseDateInput(today)

    const offDays = new Set((historyData?.offDays ?? []).map((off) => off.date))

    for (let cursor = new Date(end); cursor >= start; cursor.setDate(cursor.getDate() - 1)) {
      if (cursor > todayDate) continue
      const key = toDateInputValue(cursor)
      const row = byDate.get(key)
      if (offDays.has(key) && !(row && (row.status === 'SUBMITTED' || row.filledMinutes > 0))) {
        continue
      }
      if (!row) {
        cards.push({
          date: key,
          label: formatHistoryDayLabel(cursor),
          status: 'MISSING',
          minutes: 0,
          source: 'missing',
        })
        continue
      }
      if (row.status === 'SUBMITTED') {
        cards.push({
          date: key,
          label: formatHistoryDayLabel(cursor),
          status: 'SUBMITTED',
          minutes: row.filledMinutes,
          source: 'api',
        })
      } else if (row.filledMinutes > 0 || (row.summary && row.summary.trim())) {
        cards.push({
          date: key,
          label: formatHistoryDayLabel(cursor),
          status: 'DRAFT',
          minutes: row.filledMinutes,
          source: 'api',
        })
      } else if (key < today) {
        cards.push({
          date: key,
          label: formatHistoryDayLabel(cursor),
          status: 'MISSING',
          minutes: 0,
          source: 'api',
        })
      } else {
        cards.push({
          date: key,
          label: formatHistoryDayLabel(cursor),
          status: 'DRAFT',
          minutes: row.filledMinutes,
          source: 'api',
        })
      }
    }
    return cards
  }, [historyBounds.from, historyBounds.to, historyData?.items, historyData?.offDays, today])

  const setTab = (next: 'today' | 'history') => {
    const params = new URLSearchParams(searchParams)
    if (next === 'history') params.set('tab', 'history')
    else params.delete('tab')
    setSearchParams(params)
  }

  const setDate = (date: string) => {
    const params = new URLSearchParams(searchParams)
    params.set('date', date)
    params.delete('tab')
    setSearchParams(params)
    setSummaryDraft(null)
    setNotice(null)
  }

  const openEditor = (slot?: WorksheetSlot | null, fromMinutes?: number) => {
    if (day?.status === 'SUBMITTED') {
      setNotice('This day is already submitted and cannot be edited.')
      return
    }
    if (readOnly) {
      setNotice('The EOD deadline for this date has passed. Request an edit to update it.')
      return
    }
    // Mobile: full-page editor. Desktop: modal matching laptop design.
    const isDesktop = window.matchMedia('(min-width: 1024px)').matches
    if (!isDesktop) {
      if (slot) {
        navigate(`${basePath}/${selectedDate}/slots/${slot.id}`)
      } else {
        navigate(`${basePath}/${selectedDate}/slots/new`)
      }
      return
    }
    setEditingSlot(slot ?? null)
    setDefaultStartMinutes(fromMinutes)
    setEditorOpen(true)
  }

  const handleSaveSummary = async () => {
    try {
      await patchDay({ date: selectedDate, summary: summaryValue || null }).unwrap()
      setSummaryDraft(null)
      setNotice('Draft saved')
    } catch (error) {
      setNotice(getWorksheetErrorMessage(error, 'Could not save draft'))
    }
  }

  const openSubmitConfirm = () => {
    if (!day || readOnly) return
    if (!worksheetDayHasWork(day)) {
      setNotice('Add at least one work update before submitting EOD.')
      return
    }
    setSubmitError(null)
    setSubmitConfirmOpen(true)
  }

  const handleConfirmSubmit = async () => {
    setSubmitError(null)
    try {
      if (summaryDraft !== null) {
        await patchDay({ date: selectedDate, summary: summaryValue || null }).unwrap()
        setSummaryDraft(null)
      }
      const submitted = await submitDay(selectedDate).unwrap()
      setSubmitConfirmOpen(false)
      setSubmitSuccessMinutes(submitted.filledMinutes)
      setSubmitSuccessOpen(true)
    } catch (error) {
      const message = getWorksheetErrorMessage(error, 'Could not submit EOD')
      setSubmitError(message)
    }
  }

  return (
    <div className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col gap-4 pb-28 lg:pb-8">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-[#17213A]">Worksheet</h1>
          <p className="text-sm text-[#667085]">
            Log what you worked on with dynamic time ranges, then submit your EOD update.
          </p>
        </div>
        <div className="inline-flex rounded-2xl bg-[#F2F4F7] p-1 self-start">
          <button
            type="button"
            onClick={() => setTab('today')}
            className={cn(
              'rounded-xl px-4 py-2 text-sm font-semibold',
              tab === 'today' ? 'bg-white text-[#0F766E] shadow-sm' : 'text-[#667085]',
            )}
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => setTab('history')}
            className={cn(
              'rounded-xl px-4 py-2 text-sm font-semibold',
              tab === 'history' ? 'bg-white text-[#0F766E] shadow-sm' : 'text-[#667085]',
            )}
          >
            History
          </button>
        </div>
      </header>

      {notice ? (
        <p className="rounded-xl border border-[#CCFBF1] bg-[#F0FDFA] px-3 py-2 text-sm text-[#0F766E]">
          {notice}
        </p>
      ) : null}

      {tab === 'today' ? (
        <>
          <WorksheetWeekStrip
            selectedDate={selectedDate}
            onSelect={setDate}
            loggedByDate={loggedByDate}
            dayMarkers={dayMarkers}
          />

          {dayLoading ? (
            <div className="flex items-center gap-2 text-sm text-[#667085]">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading day…
            </div>
          ) : dayError ? (
            <div className="space-y-2 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <p>{getWorksheetErrorMessage(dayErr, 'Could not load worksheet')}</p>
              <Button type="button" variant="outline" size="sm" onClick={() => void refetchDay()}>
                Retry
              </Button>
            </div>
          ) : day ? (
            <>
              {day.status === 'SUBMITTED' ? (
                <p className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-2 text-sm text-[#047857]">
                  This worksheet day has been submitted and is locked for editing. Open the{' '}
                  <button
                    type="button"
                    className="font-semibold underline underline-offset-2"
                    onClick={() => setTab('history')}
                  >
                    History
                  </button>{' '}
                  tab to review past days.
                </p>
              ) : null}

              {access ? (
                <WorksheetDeadlineBanner
                  access={access}
                  busy={cancelState.isLoading}
                  onRequestEdit={() => setRequestDate(selectedDate)}
                  onCancelRequest={(id) => void handleCancelRequest(id)}
                />
              ) : null}

              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <article className="rounded-2xl border border-[#E2E6EF] bg-white p-4 shadow-sm">
                  <p className="text-xs font-semibold tracking-wide text-[#98A2B3] uppercase">
                    Logged today
                  </p>
                  <p className="mt-2 text-2xl font-bold text-[#17213A]">
                    {formatDurationMinutes(filledMinutes)}{' '}
                    <span className="text-base font-semibold text-[#667085]">
                      of {formatDurationMinutes(targetMinutes)}
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-[#667085]">
                    {formatDurationMinutes(remainingMinutes)} remaining
                  </p>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#E2E6EF]">
                    <div
                      className="h-full rounded-full bg-[#0F766E]"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </article>
                <article className="rounded-2xl border border-[#E2E6EF] bg-white p-4 shadow-sm">
                  <p className="text-xs font-semibold tracking-wide text-[#98A2B3] uppercase">Done</p>
                  <p className="mt-2 text-2xl font-bold text-[#15803D]">{day.counts.done}</p>
                  <p className="mt-1 text-xs text-[#667085]">Updates completed</p>
                </article>
                <article className="rounded-2xl border border-[#E2E6EF] bg-white p-4 shadow-sm">
                  <p className="text-xs font-semibold tracking-wide text-[#98A2B3] uppercase">
                    In progress
                  </p>
                  <p className="mt-2 text-2xl font-bold text-[#C2410C]">{day.counts.inProgress}</p>
                  <p className="mt-1 text-xs text-[#667085]">Updates ongoing</p>
                </article>
                <article className="rounded-2xl border border-[#E2E6EF] bg-white p-4 shadow-sm">
                  <p className="text-xs font-semibold tracking-wide text-[#98A2B3] uppercase">
                    Blocked
                  </p>
                  <p className="mt-2 text-2xl font-bold text-[#B91C1C]">{day.counts.blocked}</p>
                  <p className="mt-1 text-xs text-[#667085]">Need attention</p>
                </article>
              </div>

              <div className="grid gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(280px,0.9fr)]">
                <div className="space-y-4">
                  <div className="hidden lg:block">
                    <WorksheetTimeTaskTable
                      slots={day.slots}
                      nextStartMinutes={nextStartMinutes}
                      readOnly={readOnly}
                      onAdd={(from) => openEditor(null, from)}
                      onEdit={(slot) => openEditor(slot)}
                    />
                  </div>
                  <div className="rounded-2xl border border-[#E2E6EF] bg-white p-4 shadow-sm lg:hidden">
                    <div className="mb-3 flex items-center justify-between">
                      <h2 className="text-sm font-semibold text-[#17213A]">Updates</h2>
                      <WorksheetDayStatusBadge status={day.status} />
                    </div>
                    <WorksheetSlotTimeline
                      slots={day.slots}
                      readOnly={readOnly}
                      onAdd={() => openEditor(null, nextStartMinutes)}
                      onEdit={(slot) => openEditor(slot)}
                    />
                  </div>
                </div>

                <aside className="space-y-3">
                  <section className="rounded-2xl border border-[#E2E6EF] bg-white p-4 shadow-sm">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <h2 className="text-sm font-semibold text-[#17213A]">End-of-day summary</h2>
                      <WorksheetDayStatusBadge status={day.status} />
                    </div>
                    <textarea
                      className="min-h-32 w-full rounded-xl border border-[#E2E6EF] px-3 py-2 text-sm disabled:cursor-not-allowed disabled:bg-[#F9FAFB] disabled:text-[#667085]"
                      value={summaryValue}
                      readOnly={readOnly}
                      disabled={readOnly}
                      onChange={(event) => setSummaryDraft(event.target.value)}
                      placeholder="What did you complete today? Anything blocked or carried over to tomorrow?"
                    />
                  </section>

                  <div className="fixed inset-x-0 bottom-16 z-20 space-y-2 border-t border-[#E2E6EF] bg-white/95 p-3 backdrop-blur lg:static lg:border-0 lg:bg-transparent lg:p-0">
                    {day.status === 'SUBMITTED' ? (
                      <div className="w-full rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-3 text-center text-sm font-medium text-[#047857]">
                        EOD submitted — locked for editing
                      </div>
                    ) : readOnly ? (
                      <div className="w-full rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-center text-sm font-medium text-[#B45309]">
                        Locked — EOD deadline passed
                      </div>
                    ) : (
                      <>
                        <Button
                          type="button"
                          variant="outline"
                          className="w-full border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E]"
                          onClick={() => openEditor(null, nextStartMinutes)}
                        >
                          <Plus className="h-4 w-4" /> Add update
                        </Button>
                        <Button
                          type="button"
                          className="w-full bg-[#0F766E] hover:bg-[#115E59]"
                          disabled={
                            submitState.isLoading ||
                            patchState.isLoading ||
                            !worksheetDayHasWork(day)
                          }
                          onClick={openSubmitConfirm}
                        >
                          {submitState.isLoading ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Send className="h-4 w-4" />
                          )}
                          Submit EOD
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          className="hidden w-full lg:inline-flex"
                          disabled={patchState.isLoading}
                          onClick={() => void handleSaveSummary()}
                        >
                          Save draft
                        </Button>
                      </>
                    )}
                  </div>
                </aside>
              </div>
            </>
          ) : null}
        </>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <label className="text-sm font-medium text-[#344054]" htmlFor="history-month">
              Month
            </label>
            <input
              id="history-month"
              type="month"
              className="rounded-xl border border-[#E2E6EF] px-3 py-2 text-sm"
              value={`${historyMonth.year}-${String(historyMonth.month + 1).padStart(2, '0')}`}
              onChange={(event) => {
                const [y, m] = event.target.value.split('-').map(Number)
                setHistoryMonth({ year: y, month: (m ?? 1) - 1 })
              }}
            />
            {historyFetching ? (
              <span className="inline-flex items-center gap-1 text-xs text-[#667085]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Updating…
              </span>
            ) : null}
          </div>

          <div className="grid grid-cols-3 gap-2">
            {[
              {
                label: 'Submitted',
                value: historyData?.history.submitted ?? 0,
                className: 'text-[#15803D]',
              },
              {
                label: 'Missing',
                value: historyData?.history.missing ?? 0,
                className: 'text-[#B91C1C]',
              },
              {
                label: 'Avg hours',
                value: formatDurationMinutes(historyData?.history.avgMinutes ?? 0),
                className: 'text-[#17213A]',
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-[#E2E6EF] bg-white px-3 py-3 text-center shadow-sm"
              >
                <p className={cn('text-lg font-bold', stat.className)}>{stat.value}</p>
                <p className="text-[11px] text-[#667085]">{stat.label}</p>
              </div>
            ))}
          </div>

          {historyLoading ? (
            <div className="flex items-center gap-2 text-sm text-[#667085]">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading history from API…
            </div>
          ) : historyError ? (
            <div className="space-y-2 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <p>{getWorksheetErrorMessage(historyErr, 'Could not load worksheet history')}</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void refetchHistory()}
              >
                Retry
              </Button>
            </div>
          ) : historyCards.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#E2E6EF] bg-white p-8 text-center text-sm text-[#667085]">
              No workdays in this month yet.
            </div>
          ) : (
            <div className="space-y-3">
              {historyCards.map((card) => (
                <article
                  key={card.date}
                  className="rounded-2xl border border-[#E2E6EF] bg-white p-4 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-[#17213A]">{card.label}</p>
                      <p className="mt-1 text-sm text-[#667085]">
                        {card.status === 'MISSING' && card.minutes === 0
                          ? 'No updates logged'
                          : `${formatDurationMinutes(card.minutes)} logged${
                              card.status === 'DRAFT' ? ' so far' : ''
                            }`}
                      </p>
                    </div>
                    <WorksheetDayStatusBadge status={card.status} />
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    {historyMarkers[card.date] === 'PENDING' ? (
                      <span className="rounded-full bg-[#FEF3C7] px-2.5 py-1 text-xs font-semibold text-[#B45309]">
                        Edit request pending
                      </span>
                    ) : historyMarkers[card.date] === 'LOCKED' ? (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setRequestDate(card.date)}
                      >
                        Request edit
                      </Button>
                    ) : card.status === 'MISSING' ? (
                      <Button type="button" variant="outline" asChild>
                        <Link to={`${basePath}?date=${card.date}`}>
                          {historyMarkers[card.date] === 'OPEN' ? 'Add late update' : 'Add update'}
                        </Link>
                      </Button>
                    ) : null}
                    {card.status !== 'MISSING' ? (
                      <Link
                        to={`${basePath}?date=${card.date}`}
                        className="text-sm font-semibold text-[#0F766E]"
                      >
                        View entries &gt;
                      </Link>
                    ) : null}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      <WorksheetAddUpdateDialog
        open={editorOpen}
        date={selectedDate}
        slot={editingSlot}
        defaultStartMinutes={defaultStartMinutes}
        onOpenChange={setEditorOpen}
        onSaved={() => {
          void refetchDay()
          setNotice('Update saved')
        }}
      />

      <WorksheetSubmitEodDialog
        open={submitConfirmOpen}
        workDate={selectedDate}
        busy={submitState.isLoading || patchState.isLoading}
        error={submitError}
        onOpenChange={setSubmitConfirmOpen}
        onConfirm={handleConfirmSubmit}
      />

      {requestDate ? (
        <WorksheetRequestEditDialog
          date={requestDate}
          onClose={() => setRequestDate(null)}
          onSubmitted={() => {
            setRequestDate(null)
            setNotice('Edit request sent to HR')
          }}
        />
      ) : null}

      <WorksheetEodSuccessDialog
        open={submitSuccessOpen}
        workDate={selectedDate}
        filledMinutes={submitSuccessMinutes}
        targetMinutes={targetMinutes}
        onOpenChange={setSubmitSuccessOpen}
      />
    </div>
  )
}

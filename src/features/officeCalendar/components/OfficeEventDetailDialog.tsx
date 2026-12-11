import type { LucideIcon, ReactNode } from 'react'
import {
  ArrowRight,
  Bell,
  CalendarDays,
  Clock,
  Globe,
  Lock,
  Pencil,
  StickyNote,
  Trash2,
  User,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import {
  PayrollDialogBody,
  PayrollDialogCloseButton,
  PayrollDialogContent,
  PayrollDialogFooter,
  PayrollDialogOverlay,
  PayrollDialogPortal,
  PayrollDialogRoot,
} from '@/features/payroll/components/shared/PayrollDialog'

import { getApiErrorMessage } from '@/services/api/errors'

import {
  OFFICE_CALENDAR_OVERVIEW_EVENT_TYPE_TONE,
  OFFICE_CALENDAR_OVERVIEW_TONE_STYLES,
} from '../constants/officeCalendarOverviewTypeColors'
import { isOfficeCalendarEventNotifiable } from '../utils/calendarEventNotifyEligibility'
import { useOfficeCalendar } from '../hooks/useOfficeCalendar'
import { useOfficeCalendarConfirm } from '../hooks/useOfficeCalendarConfirm'
import { useOfficeCalendarToast } from '../hooks/useOfficeCalendarToast'
import type { OfficeCalendarEvent } from '../types/officeCalendar'
import { formatOfficeDate } from '../utils/formatOfficeCalendarDate'
import { officeCalendarOverviewDayMonth } from '../utils/officeCalendarOverviewDateParts'
import { CALENDAR_DIALOG_SHELL, CALENDAR_SECTION_ICON_WRAP } from './shared/officeCalendarUi'

type OfficeEventDetailDialogProps = {
  event: OfficeCalendarEvent | null
  open: boolean
  loading?: boolean
  onOpenChange: (open: boolean) => void
  canEdit: boolean
  canDelete: boolean
  canNotify?: boolean
  notifyLoading?: boolean
  onNotify?: () => void
  onEdit: () => void
  onDeleted?: () => void
}

export function OfficeEventDetailDialog({
  event,
  open,
  loading = false,
  onOpenChange,
  canEdit,
  canDelete,
  canNotify = false,
  notifyLoading = false,
  onNotify,
  onEdit,
  onDeleted,
}: OfficeEventDetailDialogProps) {
  const { removeEvent } = useOfficeCalendar()
  const { showToast } = useOfficeCalendarToast()
  const { requestConfirm } = useOfficeCalendarConfirm()

  if (!event) {
    if (!open || !loading) return null
    return (
      <OfficeEventDetailLoadingShell open={open} onOpenChange={onOpenChange} />
    )
  }

  async function handleDelete() {
    if (!event) return
    const confirmed = await requestConfirm({
      title: 'Delete event?',
      description: `Remove “${event.title}” from the office calendar.`,
    })
    if (!confirmed) return
    try {
      await removeEvent(event.id)
      showToast('Event deleted.')
      onDeleted?.()
      onOpenChange(false)
    } catch (cause) {
      showToast(getApiErrorMessage(cause, 'Could not delete event.'))
    }
  }

  const tone = OFFICE_CALENDAR_OVERVIEW_EVENT_TYPE_TONE[event.type]
  const toneStyles = OFFICE_CALENDAR_OVERVIEW_TONE_STYLES[tone]
  const schedule = formatEventSchedule(event)
  const showNotify =
    canNotify && onNotify && isOfficeCalendarEventNotifiable(event)
  const hasActions = canEdit || canDelete || showNotify

  return (
    <PayrollDialogRoot open={open} onOpenChange={onOpenChange}>
      <PayrollDialogPortal>
        <PayrollDialogOverlay />
        <PayrollDialogContent
          size="md"
          className={cn('flex max-h-[min(90vh,640px)] flex-col overflow-hidden p-0', CALENDAR_DIALOG_SHELL)}
          aria-describedby={undefined}
        >
          <div
            className={cn(
              'relative shrink-0 border-b border-hrms-border bg-hrms-muted-bg/50 px-5 py-4 pr-12',
              'border-l-[4px]',
              toneStyles.rowAccent,
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wide text-hrms-text-secondary">
                  Event details
                </p>
                <h2 className="text-xl font-bold leading-tight text-hrms-navy">{event.title}</h2>
              </div>
              <span
                className={cn(
                  'shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold capitalize',
                  toneStyles.typePill,
                )}
              >
                {event.type}
              </span>
            </div>
            <PayrollDialogCloseButton />
          </div>

          <PayrollDialogBody className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
            <EventDateHero event={event} toneStyles={toneStyles} schedule={schedule} />

            <div className="grid gap-3 sm:grid-cols-2">
              <DetailInfoCard
                icon={User}
                label="Organizer"
                value={event.organizerName || '—'}
              />
              <DetailInfoCard
                icon={event.visibility === 'public' ? Globe : Lock}
                label="Visibility"
                value={event.visibility === 'public' ? 'Public' : 'Private'}
                valueClassName="capitalize"
              />
            </div>

            {event.description.trim() ? (
              <DetailInfoCard
                icon={StickyNote}
                label="Notes"
                value={event.description}
                className="sm:col-span-2"
              />
            ) : null}
          </PayrollDialogBody>

          <PayrollDialogFooter className="gap-2 border-t border-hrms-border bg-hrms-page/35 px-5 py-3.5 sm:justify-between">
            {canDelete ? (
              <Button
                type="button"
                variant="ghost"
                className="text-hrms-danger hover:bg-red-50 hover:text-hrms-danger"
                onClick={() => void handleDelete()}
              >
                <Trash2 className="mr-1.5 h-4 w-4" aria-hidden />
                Delete
              </Button>
            ) : (
              <span className="hidden sm:block" />
            )}
            <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
              {!hasActions ? (
                <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                  Close
                </Button>
              ) : (
                <>
                  {showNotify ? (
                    <Button
                      type="button"
                      variant="outline"
                      disabled={notifyLoading}
                      onClick={() => void onNotify()}
                    >
                      <Bell className="mr-1.5 h-4 w-4" aria-hidden />
                      {notifyLoading ? 'Sending…' : 'Notify'}
                    </Button>
                  ) : null}
                  {canEdit ? (
                    <Button
                      type="button"
                      className="bg-hrms-primary text-white hover:bg-hrms-primary/90"
                      onClick={onEdit}
                    >
                      <Pencil className="mr-1.5 h-4 w-4" aria-hidden />
                      Edit event
                    </Button>
                  ) : null}
                </>
              )}
            </div>
          </PayrollDialogFooter>
        </PayrollDialogContent>
      </PayrollDialogPortal>
    </PayrollDialogRoot>
  )
}

function OfficeEventDetailLoadingShell({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  return (
    <PayrollDialogRoot open={open} onOpenChange={onOpenChange}>
      <PayrollDialogPortal>
        <PayrollDialogOverlay />
        <PayrollDialogContent
          size="md"
          className={cn('flex flex-col p-0', CALENDAR_DIALOG_SHELL)}
          onPointerDownOutside={(e) => e.preventDefault()}
        >
          <div className="border-b border-hrms-border bg-hrms-muted-bg/50 px-5 py-4">
            <div className="h-4 w-24 animate-pulse rounded bg-hrms-border/80" />
            <div className="mt-2 h-7 w-48 animate-pulse rounded bg-hrms-border/80" />
          </div>
          <PayrollDialogBody className="space-y-4 px-5 py-4">
            <div className="h-24 animate-pulse rounded-xl border border-hrms-border bg-hrms-muted-bg/40" />
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="h-20 animate-pulse rounded-xl border border-hrms-border bg-hrms-muted-bg/30" />
              <div className="h-20 animate-pulse rounded-xl border border-hrms-border bg-hrms-muted-bg/30" />
            </div>
          </PayrollDialogBody>
        </PayrollDialogContent>
      </PayrollDialogPortal>
    </PayrollDialogRoot>
  )
}

type EventScheduleCopy = {
  dateLine: string
  timeLine: string | null
  isRange: boolean
}

function formatEventSchedule(event: OfficeCalendarEvent): EventScheduleCopy {
  const dateOpts: Intl.DateTimeFormatOptions = {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }
  const startLabel = formatOfficeDate(event.startDate, dateOpts)
  const endLabel = formatOfficeDate(event.endDate, dateOpts)
  const isRange = event.endDate !== event.startDate
  const dateLine = isRange ? `${startLabel} → ${endLabel}` : startLabel
  const timeLine = event.allDay
    ? 'All day'
    : event.startTime
      ? `${event.startTime}${event.endTime ? ` – ${event.endTime}` : ''}`
      : null
  return { dateLine, timeLine, isRange }
}

function EventDateHero({
  event,
  toneStyles,
  schedule,
}: {
  event: OfficeCalendarEvent
  toneStyles: (typeof OFFICE_CALENDAR_OVERVIEW_TONE_STYLES)[keyof typeof OFFICE_CALENDAR_OVERVIEW_TONE_STYLES]
  schedule: EventScheduleCopy
}) {
  const startParts = officeCalendarOverviewDayMonth(event.startDate)
  const endParts = officeCalendarOverviewDayMonth(event.endDate)

  return (
    <div className="rounded-xl border border-hrms-border bg-white p-4 shadow-sm">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="flex shrink-0 items-center gap-2">
          <DateChip parts={startParts} toneStyles={toneStyles} />
          {schedule.isRange ? (
            <>
              <ArrowRight className="h-4 w-4 shrink-0 text-hrms-text-muted" aria-hidden />
              <DateChip parts={endParts} toneStyles={toneStyles} />
            </>
          ) : null}
        </div>
        <div className="min-w-0 flex-1 border-t border-hrms-border pt-3 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
          <p className="flex items-start gap-2 text-sm font-semibold text-hrms-navy">
            <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-hrms-text-secondary" aria-hidden />
            <span>{schedule.dateLine}</span>
          </p>
          {schedule.timeLine ? (
            <p className="mt-2 flex items-center gap-2 text-sm text-hrms-text-secondary">
              <Clock className="h-4 w-4 shrink-0" aria-hidden />
              <span>{schedule.timeLine}</span>
            </p>
          ) : null}
        </div>
      </div>
    </div>
  )
}

function DateChip({
  parts,
  toneStyles,
}: {
  parts: { day: number; month: string }
  toneStyles: (typeof OFFICE_CALENDAR_OVERVIEW_TONE_STYLES)[keyof typeof OFFICE_CALENDAR_OVERVIEW_TONE_STYLES]
}) {
  return (
    <div
      className={cn(
        'flex h-14 w-14 flex-col items-center justify-center rounded-xl',
        toneStyles.dateTile,
      )}
    >
      <span className={cn('text-lg font-bold leading-none', toneStyles.dateDay)}>{parts.day}</span>
      <span className={cn('text-[11px] font-semibold', toneStyles.dateMonth)}>{parts.month}</span>
    </div>
  )
}

function DetailInfoCard({
  icon: Icon,
  label,
  value,
  valueClassName,
  className,
}: {
  icon: LucideIcon
  label: string
  value: ReactNode
  valueClassName?: string
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex gap-3 rounded-xl border border-hrms-border bg-hrms-page/25 p-3.5',
        className,
      )}
    >
      <div className={CALENDAR_SECTION_ICON_WRAP}>
        <Icon className="h-4 w-4" aria-hidden />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-hrms-text-muted">{label}</p>
        <p className={cn('mt-1 text-sm font-medium text-hrms-navy', valueClassName)}>{value}</p>
      </div>
    </div>
  )
}

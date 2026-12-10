/**
 * Full day vs half day (1st / 2nd half) for apply-leave forms.
 */

import { cn } from '@/lib/utils'

import type { HalfDayPortion } from '../../types/leaveRequest'
import { SettingsSegmented } from '../settings/shared/SettingsSegmented'
import { LeaveDialogField } from '../shared/LeaveDialogField'

type ApplyLeaveDayDurationControlProps = {
  portion: HalfDayPortion
  setPortion: (v: HalfDayPortion) => void
  fromDate: string
  toDate: string
  setToDate: (v: string) => void
  /** Same calendar day and policy allows half days */
  halfDayAvailable: boolean
  halfDayAllowedByPolicy: boolean
  compact?: boolean
}

export function applyLeaveDurationHint(
  portion: HalfDayPortion,
  daysCounted: number | undefined,
  hasDates: boolean,
): string | null {
  if (!hasDates) return null
  if (portion === 'first_half') return 'Half day · 1st half (0.5 day)'
  if (portion === 'second_half') return 'Half day · 2nd half (0.5 day)'
  if (daysCounted === 1) return 'Full day · a day'
  if (daysCounted !== undefined && daysCounted > 0) {
    return `Full day · ${daysCounted} working day${daysCounted === 1 ? '' : 's'} in this range`
  }
  return null
}

export function ApplyLeaveDayDurationControl({
  portion,
  setPortion,
  fromDate,
  toDate,
  setToDate,
  halfDayAvailable,
  halfDayAllowedByPolicy,
  compact,
}: ApplyLeaveDayDurationControlProps) {
  const dayMode = portion === 'full' ? 'full' : 'half'
  const multiDay = Boolean(fromDate && toDate && fromDate !== toDate)
  const waitingForSingleDay =
    halfDayAllowedByPolicy && fromDate && toDate && fromDate !== toDate

  const selectFullDay = () => {
    setPortion('full')
  }

  const selectHalfDay = () => {
    if (!fromDate) return
    if (!toDate || toDate !== fromDate) setToDate(fromDate)
    if (portion === 'full') setPortion('first_half')
  }

  if (!fromDate && halfDayAllowedByPolicy) {
    return (
      <LeaveDialogField label="Day duration" htmlFor="leave-day-mode-full">
        <div className="space-y-2">
          <SettingsSegmented
            ariaLabel="Full day or half day"
            value="full"
            onChange={(next) => {
              if (next === 'half') return
              selectFullDay()
            }}
            options={[
              { value: 'full', label: 'Full day' },
              { value: 'half', label: 'Half day' },
            ]}
          />
          <p className="text-xs text-hrms-text-muted">Choose a from date to enable half day.</p>
        </div>
      </LeaveDialogField>
    )
  }

  if (!halfDayAllowedByPolicy) {
    return fromDate && toDate ? (
      <p className={cn('text-xs text-hrms-text-muted', compact && 'font-medium text-hrms-navy')}>
        Duration: <span className="text-hrms-navy">Full day</span>
      </p>
    ) : null
  }

  return (
    <LeaveDialogField label="Day duration" htmlFor="leave-day-mode-full">
      <div className="space-y-2.5">
        <SettingsSegmented
          ariaLabel="Full day or half day"
          value={halfDayAvailable && dayMode === 'half' ? 'half' : 'full'}
          onChange={(next) => {
            if (next === 'half') selectHalfDay()
            else selectFullDay()
          }}
          options={[
            { value: 'full', label: 'Full day' },
            {
              value: 'half',
              label: 'Half day',
            },
          ]}
        />
        {waitingForSingleDay ? (
          <p className="text-xs text-hrms-text-muted">
            Half day applies to a single date — set <span className="font-medium">To</span> the same as{' '}
            <span className="font-medium">From</span>, or choose Half day to use one day.
          </p>
        ) : null}
        {halfDayAvailable && dayMode === 'half' ? (
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-hrms-text-secondary">Which half?</p>
            <SettingsSegmented
              ariaLabel="First or second half"
              value={portion === 'second_half' ? 'second_half' : 'first_half'}
              onChange={(next) =>
                setPortion(next === 'second_half' ? 'second_half' : 'first_half')
              }
              options={[
                { value: 'first_half', label: '1st half' },
                { value: 'second_half', label: '2nd half' },
              ]}
            />
          </div>
        ) : null}
        {halfDayAvailable && dayMode === 'full' && !multiDay ? (
          <p className="text-xs text-hrms-text-muted">Full day counts as a day.</p>
        ) : null}
      </div>
    </LeaveDialogField>
  )
}
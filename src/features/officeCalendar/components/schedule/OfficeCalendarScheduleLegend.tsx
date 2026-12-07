/**
 * Category filter chips with month counts on the schedule calendar card.
 */

import { cn } from '@/lib/utils'

import type { OfficeCalendarScheduleCategory } from '../../constants/officeCalendarScheduleCategoryColors'
import {
  OFFICE_CALENDAR_SCHEDULE_CATEGORY_STYLES,
  OFFICE_CALENDAR_SCHEDULE_CATEGORIES,
} from '../../constants/officeCalendarScheduleCategoryColors'
import { SCHEDULE_CARD_INSET_X, SCHEDULE_MOTION } from './officeCalendarScheduleUi'

const LABELS: Record<OfficeCalendarScheduleCategory, string> = {
  holiday: 'Holiday',
  weeklyOff: 'Weekly off',
  event: 'Event',
  meeting: 'Meeting',
  training: 'Training',
}

const CHIP_BASE =
  'inline-flex h-8 items-center justify-center gap-1.5 rounded-full border px-2.5 text-xs font-semibold'

type OfficeCalendarScheduleLegendProps = {
  counts: Record<OfficeCalendarScheduleCategory, number>
  hidden: Set<OfficeCalendarScheduleCategory>
  onToggle: (category: OfficeCalendarScheduleCategory) => void
}

export function OfficeCalendarScheduleLegend({ counts, hidden, onToggle }: OfficeCalendarScheduleLegendProps) {
  return (
    <div
      className={cn(
        SCHEDULE_CARD_INSET_X,
        'flex flex-col gap-2.5 border-t border-gray-200 py-2.5 lg:flex-row lg:items-center lg:justify-between',
      )}
    >
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
        {OFFICE_CALENDAR_SCHEDULE_CATEGORIES.map((category) => {
          const active = !hidden.has(category)
          const styles = OFFICE_CALENDAR_SCHEDULE_CATEGORY_STYLES[category]
          return (
            <button
              key={category}
              type="button"
              aria-pressed={active}
              className={cn(
                CHIP_BASE,
                'w-full min-w-0 sm:w-auto',
                SCHEDULE_MOTION,
                active ? styles.chipActive : 'border-gray-200 bg-white text-gray-500',
              )}
              onClick={() => onToggle(category)}
            >
              <span
                className={cn('h-2 w-2 shrink-0 rounded-full', active ? styles.chipDot : 'bg-gray-300')}
                aria-hidden
              />
              <span className="truncate">
                {LABELS[category]} {counts[category]}
              </span>
            </button>
          )
        })}
        <span
          className={cn(
            CHIP_BASE,
            'w-full min-w-0 border-gray-200 bg-white text-gray-600 sm:w-auto',
          )}
        >
          <span className="h-2 w-2 shrink-0 rounded-full bg-hrms-primary" aria-hidden />
          <span>Today</span>
        </span>
      </div>
      <p className="text-xs text-gray-500 lg:shrink-0 lg:text-right">Click a type to show or hide it</p>
    </div>
  )
}
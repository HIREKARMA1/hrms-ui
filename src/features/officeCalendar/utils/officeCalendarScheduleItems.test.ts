import { describe, expect, it } from 'vitest'

import { scheduleItemOpenEventId } from './officeCalendarScheduleItems'

describe('scheduleItemOpenEventId', () => {
  it('uses eventId for multi-day grid rows (UUID-safe)', () => {
    const eventId = '8fc2f6a1-6d95-40b8-afa0-716660726916'
    expect(
      scheduleItemOpenEventId({
        id: `${eventId}-2026-12-11`,
        eventId,
        dateKey: '2026-12-11',
        category: 'event',
        title: 'Fun Friday',
        allDay: false,
        organizerName: 'Priya',
        isCompanyHoliday: false,
      }),
    ).toBe(eventId)
  })

  it('returns null for holidays and weekly off', () => {
    expect(
      scheduleItemOpenEventId({
        id: 'holiday-1',
        dateKey: '2026-01-01',
        category: 'holiday',
        title: 'New Year',
        allDay: true,
        organizerName: '',
        isCompanyHoliday: true,
      }),
    ).toBeNull()
  })
})
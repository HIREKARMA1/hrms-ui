/**
 * Holidays list + save/delete for Office Calendar provider (API or demo).
 */
import { useCallback, useMemo, useState, type Dispatch, type SetStateAction } from 'react'

import {
  useCreateHolidayMutation,
  useDeleteHolidayMutation,
  useGetHolidaysQuery,
  useUpdateHolidayMutation,
} from '@/features/leave/api/holidaysApi'
import { mapApiHolidaysListToOfficeHolidays } from '@/features/leave/utils/mapApiHolidayToOfficeHoliday'
import { mapOfficeHolidayInputToCreateRequest } from '@/features/leave/utils/mapOfficeHolidayInputToCreateRequest'

import type { OfficeHolidayListSource } from '../context/officeCalendarContext'
import {
  deleteOfficeHoliday,
  upsertOfficeHoliday,
} from '../services/officeCalendarService'
import {
  enumerateInclusiveDateRange,
  officeHolidayEndDate,
} from '../utils/holidayDateRange'
import type { OfficeHoliday, OfficeHolidayInput } from '../types/officeCalendar'

type DemoHolidaySlice = {
  demoHolidays: OfficeHoliday[]
  setDemoHolidays: Dispatch<SetStateAction<OfficeHoliday[]>>
}

export function useOfficeCalendarHolidayBranch(
  shouldFetchHolidays: boolean,
  demo: DemoHolidaySlice,
) {
  const [holidayYear, setHolidayYear] = useState(() => new Date().getFullYear())
  const [createHoliday] = useCreateHolidayMutation()
  const [updateHoliday] = useUpdateHolidayMutation()
  const [deleteHoliday] = useDeleteHolidayMutation()

  const {
    data: holidaysList,
    isLoading: holidaysLoading,
    isFetching: holidaysFetching,
    isError: holidaysIsError,
    error: holidaysError,
    refetch: refetchHolidays,
  } = useGetHolidaysQuery({ year: holidayYear }, { skip: !shouldFetchHolidays })

  const holidaysSource: OfficeHolidayListSource = shouldFetchHolidays ? 'api' : 'demo'

  const holidays = useMemo(() => {
    if (shouldFetchHolidays) {
      return mapApiHolidaysListToOfficeHolidays(holidaysList?.items ?? [])
    }
    return demo.demoHolidays
  }, [demo.demoHolidays, holidaysList?.items, shouldFetchHolidays])

  const saveHoliday = useCallback(
    async (input: OfficeHolidayInput, id?: string) => {
      const start = input.date.slice(0, 10)
      const end = officeHolidayEndDate(input)

      if (shouldFetchHolidays) {
        if (id) {
          const body = mapOfficeHolidayInputToCreateRequest({ ...input, date: start, endDate: start })
          const saved = await updateHoliday({ id, body }).unwrap()
          const savedYear = Number(saved.date.slice(0, 4))
          if (savedYear && savedYear !== holidayYear) setHolidayYear(savedYear)
          return saved
        }

        const days = enumerateInclusiveDateRange(start, end)
        let last = await createHoliday(
          mapOfficeHolidayInputToCreateRequest({ ...input, date: days[0], endDate: days[0] }),
        ).unwrap()
        for (let index = 1; index < days.length; index += 1) {
          last = await createHoliday(
            mapOfficeHolidayInputToCreateRequest({ ...input, date: days[index], endDate: days[index] }),
          ).unwrap()
        }
        const savedYear = Number(last.date.slice(0, 4))
        if (savedYear && savedYear !== holidayYear) setHolidayYear(savedYear)
        return last
      }

      if (id) {
        const saved = await upsertOfficeHoliday({ ...input, date: start, endDate: start }, id)
        demo.setDemoHolidays((current) => current.map((item) => (item.id === id ? saved : item)))
        return saved
      }

      const days = enumerateInclusiveDateRange(start, end)
      const created: OfficeHoliday[] = []
      for (const day of days) {
        created.push(await upsertOfficeHoliday({ ...input, date: day, endDate: day }))
      }
      if (created.length === 0) throw new Error('No holiday dates to save.')
      demo.setDemoHolidays((current) => [...current, ...created])
      return created[created.length - 1]
    },
    [createHoliday, demo, holidayYear, shouldFetchHolidays, updateHoliday],
  )

  const removeHoliday = useCallback(
    async (id: string) => {
      if (shouldFetchHolidays) {
        await deleteHoliday({ id, listYear: holidayYear }).unwrap()
        return
      }
      await deleteOfficeHoliday(id)
      demo.setDemoHolidays((current) => current.filter((item) => item.id !== id))
    },
    [deleteHoliday, holidayYear, shouldFetchHolidays, demo],
  )

  return {
    holidayYear,
    setHolidayYear,
    holidays,
    holidaysSource,
    holidaysFetching,
    holidaysLoading,
    holidaysIsError,
    holidaysError,
    refetchHolidays,
    saveHoliday,
    removeHoliday,
  }
}
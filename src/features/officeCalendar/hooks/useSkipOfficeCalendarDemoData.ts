import { useAppSelector } from '@/app/store/hooks'
import { selectAccessToken } from '@/features/auth/store/authSlice'

/** Signed-in sessions must not load local mock calendar/holiday stores. */
export function useSkipOfficeCalendarDemoData(): boolean {
  return Boolean(useAppSelector(selectAccessToken))
}
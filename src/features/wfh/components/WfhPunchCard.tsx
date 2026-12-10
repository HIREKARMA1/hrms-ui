/**
 * Web check-in / check-out for work-from-home days. Renders nothing on office days.
 * One check-in and one check-out per day; times come from the server clock.
 */
import { House, LogIn, LogOut } from 'lucide-react'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { getApiErrorMessage } from '@/services/api/errors'

import { useGetWfhTodayQuery, useWfhCheckInMutation, useWfhCheckOutMutation } from '../api/wfhApi'
import { formatPunchClock, formatWfhDate } from '../utils/wfhDisplay'

export function WfhPunchCard() {
  const { data, isLoading } = useGetWfhTodayQuery(undefined, { refetchOnMountOrArgChange: true })
  const [checkIn, checkInState] = useWfhCheckInMutation()
  const [checkOut, checkOutState] = useWfhCheckOutMutation()
  const [error, setError] = useState<string | null>(null)

  if (isLoading || !data?.isWfh) return null

  const busy = checkInState.isLoading || checkOutState.isLoading
  const run = async (action: () => Promise<unknown>) => {
    setError(null)
    try {
      await action()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not record your punch.'))
    }
  }

  return (
    <section className="rounded-[1.25rem] border border-[#DDD6FE] bg-gradient-to-br from-[#F5F3FF] to-white p-4 shadow-[0_2px_8px_rgba(23,33,58,0.04)] sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EDE9FE]">
            <House className="h-5 w-5 text-[#7C3AED]" aria-hidden />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-navy">
              Work from home today · {formatWfhDate(data.date)}
            </p>
            <p className="mt-0.5 text-xs text-text-secondary">
              {data.source === 'DAY' ? 'Company WFH day' : 'Approved WFH request'}
              {data.reason ? ` — ${data.reason}` : ''}
            </p>
            <p className="mt-1 text-xs text-text-secondary">
              Biometric punches are not counted today. Check in when you start and check out when
              you finish.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0">
          <div className="rounded-xl border border-border-soft bg-white px-3 py-2 text-center sm:min-w-[110px]">
            <p className="text-[11px] font-medium text-text-secondary">Check-in</p>
            <p className="text-sm font-bold text-navy">{formatPunchClock(data.checkIn?.punchTime)}</p>
          </div>
          <div className="rounded-xl border border-border-soft bg-white px-3 py-2 text-center sm:min-w-[110px]">
            <p className="text-[11px] font-medium text-text-secondary">Check-out</p>
            <p className="text-sm font-bold text-navy">{formatPunchClock(data.checkOut?.punchTime)}</p>
          </div>
          {!data.checkIn ? (
            <Button
              className="col-span-2 h-11 rounded-xl bg-teal text-white hover:bg-teal/90"
              disabled={busy}
              onClick={() => void run(() => checkIn().unwrap())}
            >
              <LogIn className="mr-2 h-4 w-4" /> Check in
            </Button>
          ) : !data.checkOut ? (
            <Button
              className="col-span-2 h-11 rounded-xl bg-[#7C3AED] text-white hover:bg-[#6D28D9]"
              disabled={busy}
              onClick={() => {
                if (window.confirm('Check out now? You can only check out once today.')) {
                  void run(() => checkOut().unwrap())
                }
              }}
            >
              <LogOut className="mr-2 h-4 w-4" /> Check out
            </Button>
          ) : (
            <p className="col-span-2 self-center text-center text-xs font-medium text-emerald-700">
              Done for today
            </p>
          )}
        </div>
      </div>
      {error ? <p className="mt-3 text-sm text-rose-700">{error}</p> : null}
    </section>
  )
}

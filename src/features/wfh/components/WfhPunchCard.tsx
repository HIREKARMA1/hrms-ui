/**
 * Web check-in / check-out with a camera photo, for work-from-home days and for client-location
 * employees on working days. Renders nothing when web check-in is not open today.
 * One check-in and one check-out per day; times come from the server clock.
 */
import { Building2, House, LogIn, LogOut } from 'lucide-react'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { getApiErrorMessage } from '@/services/api/errors'

import { useGetWfhTodayQuery, useWfhCheckInMutation, useWfhCheckOutMutation } from '../api/wfhApi'
import type { WebPunch } from '../types/wfh.types'
import { formatPunchClock, formatWfhDate } from '../utils/wfhDisplay'
import { PunchPhotoDialog } from './PunchPhotoDialog'

export function WfhPunchCard() {
  const { data, isLoading } = useGetWfhTodayQuery(undefined, { refetchOnMountOrArgChange: true })
  const [checkIn, checkInState] = useWfhCheckInMutation()
  const [checkOut, checkOutState] = useWfhCheckOutMutation()
  const [error, setError] = useState<string | null>(null)
  const [capturing, setCapturing] = useState<'IN' | 'OUT' | null>(null)

  const mode = data?.mode ?? (data?.isWfh ? 'WFH' : null)
  if (isLoading || !data || !mode) return null

  const client = mode === 'CLIENT_LOCATION'
  const busy = checkInState.isLoading || checkOutState.isLoading

  const submit = async (photo: Blob) => {
    if (!capturing) return
    setError(null)
    try {
      await (capturing === 'IN' ? checkIn(photo) : checkOut(photo)).unwrap()
      setCapturing(null)
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not record your punch.'))
    }
  }

  return (
    <section className="rounded-[1.25rem] border border-[#DDD6FE] bg-gradient-to-br from-[#F5F3FF] to-white p-4 shadow-[0_2px_8px_rgba(23,33,58,0.04)] sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EDE9FE]">
            {client ? (
              <Building2 className="h-5 w-5 text-[#7C3AED]" aria-hidden />
            ) : (
              <House className="h-5 w-5 text-[#7C3AED]" aria-hidden />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-navy">
              {client ? 'Client location today' : 'Work from home today'} ·{' '}
              {formatWfhDate(data.date)}
            </p>
            <p className="mt-0.5 text-xs text-text-secondary">
              {client
                ? 'You are set to punch from a client location'
                : data.source === 'DAY'
                  ? 'Company WFH day'
                  : 'Approved WFH request'}
              {!client && data.reason ? ` — ${data.reason}` : ''}
            </p>
            <p className="mt-1 text-xs text-text-secondary">
              {client
                ? 'Check in when you start and check out when you finish. A photo is taken with each punch.'
                : 'Biometric punches are not counted today. Check in and check out with a photo.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0">
          <PunchTile label="Check-in" punch={data.checkIn} />
          <PunchTile label="Check-out" punch={data.checkOut} />
          {!data.checkIn ? (
            <Button
              className="col-span-2 h-11 rounded-xl bg-teal text-white hover:bg-teal/90"
              disabled={busy}
              onClick={() => {
                setError(null)
                setCapturing('IN')
              }}
            >
              <LogIn className="mr-2 h-4 w-4" /> Check in
            </Button>
          ) : !data.checkOut ? (
            <Button
              className="col-span-2 h-11 rounded-xl bg-[#7C3AED] text-white hover:bg-[#6D28D9]"
              disabled={busy}
              onClick={() => {
                setError(null)
                setCapturing('OUT')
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
      {error && !capturing ? <p className="mt-3 text-sm text-rose-700">{error}</p> : null}

      {capturing ? (
        <PunchPhotoDialog
          title={capturing === 'IN' ? 'Check in' : 'Check out'}
          confirmLabel={
            capturing === 'IN' ? 'Check in now' : 'Check out now (only once today)'
          }
          busy={busy}
          error={error}
          onCancel={() => {
            setCapturing(null)
            setError(null)
          }}
          onConfirm={(photo) => void submit(photo)}
        />
      ) : null}
    </section>
  )
}

function PunchTile({ label, punch }: { label: string; punch: WebPunch | null }) {
  return (
    <div className="flex items-center justify-center gap-2 rounded-xl border border-border-soft bg-white px-3 py-2 sm:min-w-[110px]">
      {punch?.photoUrl ? (
        <a href={punch.photoUrl} target="_blank" rel="noreferrer" title={`${label} photo`}>
          <img
            src={punch.photoUrl}
            alt={`${label} photo`}
            className="h-8 w-8 rounded-full object-cover"
          />
        </a>
      ) : null}
      <div className="text-center">
        <p className="text-[11px] font-medium text-text-secondary">{label}</p>
        <p className="text-sm font-bold text-navy">{formatPunchClock(punch?.punchTime)}</p>
      </div>
    </div>
  )
}

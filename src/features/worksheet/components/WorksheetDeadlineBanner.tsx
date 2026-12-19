import { Clock3, Lock } from 'lucide-react'

import { Button } from '@/components/ui/button'

import type { WorksheetEditAccess } from '../api/worksheetsApi.types'
import { formatRequestDateTime } from '../utils/worksheetDisplay'

type Props = {
  access: WorksheetEditAccess
  busy?: boolean
  onRequestEdit: () => void
  onCancelRequest: (id: string) => void
}

/** Explains the same-day EOD deadline for the selected date and offers an edit request. */
export function WorksheetDeadlineBanner({ access, busy, onRequestEdit, onCancelRequest }: Props) {
  if (access.state === 'TODAY') {
    return (
      <p className="flex items-center gap-2 rounded-xl border border-[#E2E6EF] bg-white px-3 py-2 text-sm text-[#475467]">
        <Clock3 className="h-4 w-4 shrink-0 text-[#0F766E]" />
        Submit today&apos;s EOD before midnight. After that the day locks and needs HR approval to
        edit.
      </p>
    )
  }

  if (access.state === 'WINDOW_OPEN') {
    return (
      <p className="flex items-center gap-2 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-2 text-sm text-[#047857]">
        <Clock3 className="h-4 w-4 shrink-0" />
        HR approved your request. You can edit and submit this EOD until{' '}
        {formatRequestDateTime(access.editUntil)}.
      </p>
    )
  }

  if (access.state !== 'LOCKED') return null

  if (access.pendingRequestId) {
    const pendingId = access.pendingRequestId
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 text-sm text-[#B45309]">
        <span className="flex items-center gap-2">
          <Lock className="h-4 w-4 shrink-0" />
          Edit request sent — waiting for HR / Super Admin approval.
        </span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={busy}
          onClick={() => onCancelRequest(pendingId)}
        >
          Cancel request
        </Button>
      </div>
    )
  }

  const latest = access.latestRequest
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 text-sm text-[#B45309]">
      <span className="flex items-start gap-2">
        <Lock className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          EOD deadline passed — this date is locked.
          {latest?.status === 'REJECTED'
            ? ` Your last request was rejected${latest.reviewRemark ? `: “${latest.reviewRemark}”` : '.'}`
            : latest?.status === 'EXPIRED'
              ? ' Your approved edit window has expired.'
              : ''}
        </span>
      </span>
      <Button
        type="button"
        size="sm"
        className="bg-[#0F766E] text-white hover:bg-[#115E59]"
        onClick={onRequestEdit}
      >
        Request edit
      </Button>
    </div>
  )
}

/**
 * Leave balance cards — design: type badge, name, Available / Used / Pending.
 */

import { LEAVE_TYPE_LABELS, type LeaveTypeCode } from '../../constants/leaveTypeCodes'
import type { CompOffLot } from '../../types/compOff'
import { formatDate } from '../../utils/formatDate'
import { addDays } from '../../utils/leaveDates'
import { leaveTodayIso } from '../../utils/leaveToday'
import { LeaveTypeChip } from '../LeaveTypeChip'

export type BalanceCardModel = {
  code: string
  name?: string
  available: number
  used: number
  pending: number
  hint?: string
}

type MyLeaveBalanceCardsProps = {
  cards: BalanceCardModel[]
  compOffLots?: CompOffLot[]
  employeeId?: string
  year?: number
  title?: string
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="text-center">
      <p className="text-[11px] font-medium text-[#667085]">{label}</p>
      <p className="mt-0.5 text-[16px] font-bold tabular-nums text-[#17213A]">{value}</p>
    </div>
  )
}

export function MyLeaveBalanceCards({
  cards,
  compOffLots = [],
  employeeId = '',
  year,
  title,
}: MyLeaveBalanceCardsProps) {
  const soon = employeeId
    ? compOffLots.filter(
        (lot) =>
          lot.employeeId === employeeId &&
          lot.status === 'Available' &&
          lot.expiresOn <= addDays(leaveTodayIso(), 14),
      )
    : []
  const earliest = employeeId
    ? compOffLots
        .filter((lot) => lot.employeeId === employeeId && lot.status === 'Available')
        .sort((a, b) => a.expiresOn.localeCompare(b.expiresOn))[0]
    : undefined

  const heading =
    title ?? (year != null ? `Your leave balance (${year})` : 'Your leave balance')

  if (cards.length === 0) {
    return (
      <section className="space-y-3">
        <h3 className="text-[16px] font-bold text-[#17213A]">{heading}</h3>
        <p className="rounded-[1.25rem] border border-[#E8EBF2] bg-white px-4 py-5 text-sm text-[#667085]">
          No leave balance for this year.
        </p>
      </section>
    )
  }

  return (
    <section className="space-y-3">
      <h3 className="text-[16px] font-bold text-[#17213A]">{heading}</h3>
      <div className="space-y-3">
        {cards.map((card) => {
          const name =
            card.name ?? LEAVE_TYPE_LABELS[card.code as LeaveTypeCode] ?? card.code
          return (
            <article
              key={card.code}
              className="rounded-[1.25rem] border border-[#E8EBF2] bg-white p-4 shadow-[0_2px_8px_rgba(23,33,58,0.04)]"
            >
              <div className="flex flex-wrap items-center gap-2">
                <LeaveTypeChip code={card.code} abbreviated />
                <p className="text-[14px] font-semibold text-[#17213A]">{name}</p>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 border-t border-[#EEF0F6] pt-3">
                <Metric label="Available" value={card.available} />
                <Metric label="Used" value={card.used} />
                <Metric label="Pending" value={card.pending} />
              </div>
              {card.hint ? (
                <p className="mt-2 text-[11px] text-[#667085]">{card.hint}</p>
              ) : null}
              {card.code === 'CO' && earliest ? (
                <p className="mt-2 text-[11px] text-[#667085]">
                  Expires on: {formatDate(earliest.expiresOn)}
                </p>
              ) : null}
              {card.code === 'CO' && soon.length > 0 ? (
                <p className="mt-1 text-[11px] font-medium text-[#B45309]">
                  Credit expiring within 14 days
                </p>
              ) : null}
            </article>
          )
        })}
      </div>
    </section>
  )
}

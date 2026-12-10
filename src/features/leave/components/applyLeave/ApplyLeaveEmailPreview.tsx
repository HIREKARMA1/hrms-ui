/**
 * Live preview of the leave notification email body (submit template).
 */

import { cn } from '@/lib/utils'

import type { HalfDayPortion } from '../../types/leaveRequest'
import {
  formatLeaveMailDateRange,
  formatLeaveMailDayPortion,
} from '../../utils/leaveMailDisplayFormat'

export type ApplyLeaveEmailPreviewProps = {
  applicantName: string
  reason: string
  leaveTypeName: string
  leaveTypeCode: string
  fromDate: string
  toDate: string
  portion: HalfDayPortion
  totalDays: number | null
  className?: string
}

function PreviewTableRow({ label, value }: { label: string; value: string }) {
  return (
    <tr className="border-b border-gray-200 last:border-b-0">
      <td className="border-r border-gray-200 bg-gray-50/90 px-2.5 py-2 text-[11px] font-semibold text-gray-600">
        {label}
      </td>
      <td className="px-2.5 py-2 text-xs leading-snug text-gray-800">{value}</td>
    </tr>
  )
}

export function ApplyLeaveEmailPreview({
  applicantName,
  reason,
  leaveTypeName,
  leaveTypeCode,
  fromDate,
  toDate,
  portion,
  totalDays,
  className,
}: ApplyLeaveEmailPreviewProps) {
  const body =
    reason.trim() || 'Please review my leave request in HRMS.'
  const dateRange = formatLeaveMailDateRange(fromDate, toDate)
  const duration = formatLeaveMailDayPortion(portion)
  const days =
    totalDays != null && totalDays > 0 ? String(totalDays) : '—'
  const typeCell = `${leaveTypeName} (${leaveTypeCode})`

  return (
    <div
      className={cn(
        'rounded-lg border border-hrms-border/60 bg-white shadow-sm',
        className,
      )}
    >
      <div className="border-b border-hrms-border/50 px-3 py-2">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-hrms-text-muted">
          Email preview
        </p>
        <p className="mt-0.5 text-[11px] text-hrms-text-muted">
          Approvers receive this message when you send.
        </p>
      </div>
      <div className="px-3 py-3 font-sans text-[13px] leading-relaxed text-gray-800">
        <p className="mb-3">Dear Team,</p>
        <p className="mb-3 whitespace-pre-wrap break-words">{body}</p>
        <div className="-mx-1 mb-4 overflow-x-auto px-1">
        <table className="w-full min-w-[14rem] border-collapse border border-gray-200 text-left">
          <tbody>
            <PreviewTableRow label="Leave type" value={typeCell} />
            <PreviewTableRow label="Dates" value={dateRange} />
            <PreviewTableRow label="Duration" value={duration} />
            <PreviewTableRow label="Days" value={days} />
          </tbody>
        </table>
        </div>
        <p>
          Regards,
          <br />
          <span className="font-semibold text-gray-900">{applicantName}</span>
        </p>
        <p className="mt-4 text-[11px] text-gray-500">Sent via HireKarma HRMS</p>
      </div>
    </div>
  )
}
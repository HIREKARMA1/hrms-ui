import { Check, Loader2 } from 'lucide-react'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

import {
  getWorksheetErrorMessage,
  useApproveWorksheetEditRequestMutation,
  useGetWorksheetEditRequestQuery,
  useRejectWorksheetEditRequestMutation,
} from '../api/worksheetsApi'
import { WorksheetEmployeeAvatar } from './WorksheetEmployeeAvatar'
import { formatRequestDateTime, formatRequestDay } from '../utils/worksheetDisplay'
import { WorksheetEditRequestStatusBadge } from './WorksheetEditRequestStatusBadge'

const HOURS = [24, 48, 72] as const

function formatClock(iso: string | null | undefined) {
  if (!iso) return '—'
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function Tile({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="rounded-xl bg-[#F4F6FA] px-3 py-2.5">
      <p className="text-[11px] text-text-secondary">{label}</p>
      <p className={cn('text-sm font-bold text-navy', tone)}>{value}</p>
    </div>
  )
}

type Props = {
  requestId: string
  onClose: () => void
  onDone: (message: string) => void
}

export function WorksheetEditRequestDialog({ requestId, onClose, onDone }: Props) {
  const { data, isLoading, isError, error } = useGetWorksheetEditRequestQuery(requestId)
  const [approve, approveState] = useApproveWorksheetEditRequestMutation()
  const [reject, rejectState] = useRejectWorksheetEditRequestMutation()
  const [hours, setHours] = useState<(typeof HOURS)[number]>(48)
  const [remark, setRemark] = useState('')
  const [actionError, setActionError] = useState<string | null>(null)

  const busy = approveState.isLoading || rejectState.isLoading
  const pending = data?.status === 'PENDING'
  const name = data ? `${data.employee.firstName} ${data.employee.lastName}`.trim() : ''

  const run = async (action: 'approve' | 'reject') => {
    setActionError(null)
    try {
      if (action === 'approve') {
        await approve({ id: requestId, hours, remark: remark.trim() || undefined }).unwrap()
        onDone(`Editing allowed for ${hours} hours`)
      } else {
        await reject({ id: requestId, remark: remark.trim() || undefined }).unwrap()
        onDone('Request rejected')
      }
    } catch (err) {
      setActionError(getWorksheetErrorMessage(err, 'Could not update this request.'))
    }
  }

  const attendanceStatus = data?.attendance?.status?.replace(/_/g, ' ') ?? '—'

  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto">
        <DialogHeader className="pr-8">
          <div className="flex items-start justify-between gap-3">
            <div>
              <DialogTitle>EOD edit request</DialogTitle>
              <DialogDescription>
                {data
                  ? `${formatRequestDay(data.workDate)} · requested ${formatRequestDateTime(data.createdAt)}`
                  : 'Loading…'}
              </DialogDescription>
            </div>
            {data ? <WorksheetEditRequestStatusBadge status={data.status} /> : null}
          </div>
        </DialogHeader>

        {isLoading ? (
          <p className="flex items-center gap-2 text-sm text-text-secondary">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading request…
          </p>
        ) : isError || !data ? (
          <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {getWorksheetErrorMessage(error, 'Could not load this request.')}
          </p>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <WorksheetEmployeeAvatar name={name} seed={data.employee.id} className="h-10 w-10 text-sm" />
              <div>
                <p className="font-semibold text-navy">{name}</p>
                <p className="text-xs text-text-secondary">
                  {[data.employee.departmentName, data.employee.designation].filter(Boolean).join(' · ')}
                </p>
              </div>
            </div>

            <div>
              <p className="mb-1.5 text-xs font-semibold text-navy">Reason from employee</p>
              <p className="whitespace-pre-wrap rounded-xl border border-border-soft bg-[#F8FAFC] px-3 py-2.5 text-sm text-[#344054]">
                {data.reason}
              </p>
            </div>

            <div>
              <p className="mb-1.5 text-xs font-semibold text-navy">Attendance on this date</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <Tile label="First in" value={formatClock(data.attendance?.firstIn)} />
                <Tile label="Last out" value={formatClock(data.attendance?.lastOut)} />
                <Tile
                  label="Status"
                  value={attendanceStatus}
                  tone={data.attendance?.status === 'PRESENT' ? 'text-[#047857]' : undefined}
                />
                <Tile
                  label="EOD"
                  value={
                    data.eodStatus === 'SUBMITTED'
                      ? 'Submitted'
                      : data.eodStatus === 'DRAFT'
                        ? 'Draft saved'
                        : 'Not submitted'
                  }
                  tone={data.eodStatus === 'SUBMITTED' ? 'text-[#047857]' : 'text-[#B91C1C]'}
                />
              </div>
              {!data.attendance ? (
                <p className="mt-1.5 text-[11px] text-text-secondary">
                  Attendance could not be loaded for this date.
                </p>
              ) : null}
            </div>

            {pending ? (
              <>
                <div>
                  <p className="mb-1.5 text-xs font-semibold text-navy">Allow editing for</p>
                  <div className="grid grid-cols-3 gap-2">
                    {HOURS.map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setHours(option)}
                        className={cn(
                          'rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors',
                          hours === option
                            ? 'border-[#0F766E] bg-[#ECFDF5] text-[#0F766E]'
                            : 'border-border-soft text-[#344054] hover:bg-[#F8FAFC]',
                        )}
                      >
                        {option} hours
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="mb-1.5 text-xs font-semibold text-navy">Remark (optional)</p>
                  <Textarea
                    value={remark}
                    onChange={(event) => setRemark(event.target.value)}
                    placeholder="Add a note for the employee."
                    rows={3}
                    maxLength={500}
                  />
                </div>
              </>
            ) : (
              <div className="rounded-xl border border-border-soft bg-[#F8FAFC] px-3 py-2.5 text-sm text-[#344054]">
                <p>
                  Reviewed {formatRequestDateTime(data.reviewedAt)}
                  {data.reviewedByName ? ` by ${data.reviewedByName}` : ''}
                </p>
                {data.editUntil && (data.status === 'APPROVED' || data.status === 'EXPIRED') ? (
                  <p>Edit window until {formatRequestDateTime(data.editUntil)}</p>
                ) : null}
                {data.status === 'USED' ? <p>EOD submitted {formatRequestDateTime(data.usedAt)}</p> : null}
                {data.reviewRemark ? <p className="mt-1 text-text-secondary">“{data.reviewRemark}”</p> : null}
              </div>
            )}

            {actionError ? <p className="text-sm text-red-600">{actionError}</p> : null}
          </div>
        )}

        <DialogFooter className="border-t border-border-soft pt-4 sm:justify-between">
          {pending ? (
            <>
              <Button
                type="button"
                variant="outline"
                className="border-red-200 text-red-700 hover:bg-red-50"
                disabled={busy}
                onClick={() => void run('reject')}
              >
                Reject
              </Button>
              <div className="flex gap-2">
                <Button type="button" variant="outline" onClick={onClose} disabled={busy}>
                  Cancel
                </Button>
                <Button
                  type="button"
                  className="gap-1.5 bg-[#0F766E] text-white hover:bg-[#115E59]"
                  disabled={busy}
                  onClick={() => void run('approve')}
                >
                  {approveState.isLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Check className="h-4 w-4" />
                  )}
                  Approve and allow edit
                </Button>
              </div>
            </>
          ) : (
            <Button type="button" variant="outline" className="ml-auto" onClick={onClose}>
              Close
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

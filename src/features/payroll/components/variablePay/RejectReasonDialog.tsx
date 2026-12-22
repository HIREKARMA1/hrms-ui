import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'

import { RecordDialog } from '../employeePayroll/RecordDialog'

export function RejectReasonDialog({
  title,
  description,
  busy,
  onClose,
  onConfirm,
}: {
  title: string
  description: string
  busy?: boolean
  onClose: () => void
  onConfirm: (reason: string) => void
}) {
  const [reason, setReason] = useState('')
  const trimmed = reason.trim()

  return (
    <RecordDialog
      title={title}
      description={description}
      size="sm"
      onClose={onClose}
      footer={
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="danger"
            disabled={!trimmed || busy}
            onClick={() => onConfirm(trimmed)}
          >
            {busy ? 'Rejecting…' : 'Reject'}
          </Button>
        </div>
      }
    >
      <div>
        <Label htmlFor="vp-reject-reason" className="text-xs font-semibold text-hrms-navy">
          Reason
        </Label>
        <textarea
          id="vp-reject-reason"
          className="mt-1.5 min-h-24 w-full rounded-xl border border-hrms-border px-3 py-2 text-sm text-hrms-navy focus-visible:ring-2 focus-visible:ring-hrms-focus focus-visible:outline-none"
          maxLength={300}
          value={reason}
          placeholder="Tell the employee why this was rejected"
          onChange={(e) => setReason(e.target.value)}
        />
      </div>
    </RecordDialog>
  )
}

import { Loader2 } from 'lucide-react'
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

import {
  getWorksheetErrorMessage,
  useCreateWorksheetEditRequestMutation,
} from '../api/worksheetsApi'
import { formatLongDayLabel, parseDateInput } from '../utils/worksheetTime'

type Props = {
  date: string
  onClose: () => void
  onSubmitted: () => void
}

/** Employee asks HR / Super Admin to reopen a missed EOD date. Mount only while open. */
export function WorksheetRequestEditDialog({ date, onClose, onSubmitted }: Props) {
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [createRequest, { isLoading }] = useCreateWorksheetEditRequestMutation()
  const tooShort = reason.trim().length < 3

  const submit = async () => {
    setError(null)
    try {
      await createRequest({ date, reason: reason.trim() }).unwrap()
      onSubmitted()
    } catch (err) {
      setError(getWorksheetErrorMessage(err, 'Could not send the request.'))
    }
  }

  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Request EOD edit</DialogTitle>
          <DialogDescription>
            The deadline for {formatLongDayLabel(parseDateInput(date))} has passed. HR or Super
            Admin can reopen it so you can add and submit your EOD.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-navy" htmlFor="eod-edit-reason">
            Reason
          </label>
          <Textarea
            id="eod-edit-reason"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Why couldn't you submit the EOD on time?"
            rows={4}
            maxLength={500}
          />
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button
            type="button"
            className="bg-[#0F766E] text-white hover:bg-[#115E59]"
            disabled={isLoading || tooShort}
            onClick={() => void submit()}
          >
            {isLoading ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null}
            Send request
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

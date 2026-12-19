import { Loader2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

import { formatLongDayLabel, parseDateInput } from '../utils/worksheetTime'

type WorksheetSubmitEodDialogProps = {
  open: boolean
  workDate: string
  busy?: boolean
  error?: string | null
  onOpenChange: (open: boolean) => void
  onConfirm: () => void | Promise<void>
}

export function WorksheetSubmitEodDialog({
  open,
  workDate,
  busy = false,
  error = null,
  onOpenChange,
  onConfirm,
}: WorksheetSubmitEodDialogProps) {
  const dayLabel = formatLongDayLabel(parseDateInput(workDate))

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!busy) onOpenChange(next)
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Submit end-of-day update?</DialogTitle>
          <DialogDescription className="text-left text-[#667085]">
            Your time entries and summary for{' '}
            <span className="font-semibold text-[#17213A]">{dayLabel}</span> will be sent to HR.
            You can still review this day in History after submitting.
          </DialogDescription>
        </DialogHeader>

        {error ? (
          <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        ) : null}

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            className="bg-[#0F766E] hover:bg-[#115E59]"
            disabled={busy}
            onClick={() => void onConfirm()}
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Submit
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
import { CheckCircle2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'

import { formatDurationMinutes, formatLongDayLabel, parseDateInput } from '../utils/worksheetTime'

type WorksheetEodSuccessDialogProps = {
  open: boolean
  workDate: string
  filledMinutes: number
  targetMinutes: number
  onOpenChange: (open: boolean) => void
}

export function WorksheetEodSuccessDialog({
  open,
  workDate,
  filledMinutes,
  targetMinutes,
  onOpenChange,
}: WorksheetEodSuccessDialogProps) {
  const dayLabel = formatLongDayLabel(parseDateInput(workDate))
  const loggedLabel = formatDurationMinutes(filledMinutes)
  const targetLabel = formatDurationMinutes(targetMinutes)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-[#E2E6EF] sm:max-w-md">
        <div className="flex flex-col items-center pt-2 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#D1FAE5] shadow-inner">
            <CheckCircle2 className="h-9 w-9 text-[#059669]" strokeWidth={2} />
          </div>

          <DialogTitle className="mt-5 text-xl font-bold text-[#17213A]">
            EOD submitted successfully
          </DialogTitle>
          <DialogDescription className="mt-2 text-base text-[#667085]">
            Your worksheet for{' '}
            <span className="font-semibold text-[#17213A]">{dayLabel}</span> has been sent to HR.
          </DialogDescription>

          <div className="mt-6 w-full rounded-2xl border border-[#E2E6EF] bg-[#F9FAFB] px-4 py-4">
            <div className="flex items-center justify-between gap-4 text-sm">
              <span className="text-[#667085]">Time logged</span>
              <span className="font-semibold text-[#17213A]">
                {loggedLabel}
                <span className="font-normal text-[#98A2B3]"> of {targetLabel}</span>
              </span>
            </div>
            <div className="mt-3 flex items-center justify-between gap-4 text-sm">
              <span className="text-[#667085]">Status</span>
              <span className="inline-flex rounded-full bg-[#DCFCE7] px-3 py-0.5 text-xs font-semibold uppercase tracking-wide text-[#15803D]">
                Submitted
              </span>
            </div>
          </div>

          <p className="mt-4 text-xs text-[#98A2B3]">
            This day is now locked for editing. Review it anytime from the History tab.
          </p>

          <Button
            type="button"
            className="mt-6 w-full bg-[#0F766E] hover:bg-[#115E59]"
            onClick={() => onOpenChange(false)}
          >
            Done
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
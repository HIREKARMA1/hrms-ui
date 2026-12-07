import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

import type { WorksheetSlot } from '../api/worksheetsApi.types'
import { formatLongDayLabel, parseDateInput } from '../utils/worksheetTime'
import { WorksheetUpdateForm } from './WorksheetUpdateForm'

type WorksheetAddUpdateDialogProps = {
  open: boolean
  date: string
  slot?: WorksheetSlot | null
  defaultStartMinutes?: number
  onOpenChange: (open: boolean) => void
  onSaved: () => void
}

export function WorksheetAddUpdateDialog({
  open,
  date,
  slot,
  defaultStartMinutes,
  onOpenChange,
  onSaved,
}: WorksheetAddUpdateDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{slot ? 'Edit update' : 'Add update'}</DialogTitle>
          <p className="text-sm text-[#667085]">
            {formatLongDayLabel(parseDateInput(date))}
          </p>
        </DialogHeader>
        <WorksheetUpdateForm
          date={date}
          slot={slot}
          defaultStartMinutes={defaultStartMinutes}
          onCancel={() => onOpenChange(false)}
          onSuccess={() => {
            onSaved()
            onOpenChange(false)
          }}
        />
      </DialogContent>
    </Dialog>
  )
}

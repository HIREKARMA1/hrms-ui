import {
  PayrollDialogBody,
  PayrollDialogCloseButton,
  PayrollDialogContent,
  PayrollDialogHeader,
  PayrollDialogOverlay,
  PayrollDialogPortal,
  PayrollDialogRoot,
} from '@/features/payroll/components/shared/PayrollDialog'

import type { SalesLead } from '../api/salesLeadsApi.types'
import { InteractionForm } from './SalesLeadDetailSheet'

type Props = {
  lead: SalesLead
  onClose: () => void
  onNotify: (message: string, tone?: 'success' | 'error') => void
}

/** Change status / log a call for one lead from the table. Mount only while open. */
export function SalesLeadStatusDialog({ lead, onClose, onNotify }: Props) {
  return (
    <PayrollDialogRoot open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <PayrollDialogPortal>
        <PayrollDialogOverlay />
        <PayrollDialogContent size="md">
          <PayrollDialogHeader title="Change status" description={`Update the status of ${lead.fullName}.`} />
          <PayrollDialogBody>
            <InteractionForm
              lead={lead}
              onNotify={onNotify}
              onSaved={onClose}
              className="border-0 p-0 shadow-none [&>h3]:hidden"
            />
          </PayrollDialogBody>
          <PayrollDialogCloseButton />
        </PayrollDialogContent>
      </PayrollDialogPortal>
    </PayrollDialogRoot>
  )
}

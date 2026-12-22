/**
 * Set one call status on the selected leads (PATCH /leads/call-status/bulk).
 * JD Received is excluded: it needs a JD per lead.
 */

import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  PayrollDialogBody,
  PayrollDialogCloseButton,
  PayrollDialogContent,
  PayrollDialogFooter,
  PayrollDialogHeader,
  PayrollDialogOverlay,
  PayrollDialogPortal,
  PayrollDialogRoot,
} from '@/features/payroll/components/shared/PayrollDialog'
import { cn } from '@/lib/utils'
import { getApiErrorMessage } from '@/services/api/errors'

import { useListLeadCallStatusesQuery } from '../../api/leadCallStatusesApi'
import { useBulkChangeLeadCallStatusMutation } from '../../api/leadsApi'
import { CALLBACK_DATE_REQUIRED, FUTURE_HIRING_CODE } from '../../utils/leadCallback'
import { JD_RECEIVED_CODE } from '../jd/leadJdUtils'
import { CallbackDateField } from '../shared/CallbackDateField'
import { LEADS_DIALOG_HEADER_BAND, LEADS_DIALOG_SHELL } from '../shared/leadsUi'

const selectClass =
  'mt-1 h-10 w-full rounded-xl border border-hrms-border bg-white px-3 text-sm text-hrms-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hrms-focus'

type BulkCallStatusDialogProps = {
  leadIds: string[]
  onClose: () => void
  onDone?: (message: string) => void
}

/** Mount only while open so the choice resets on every open. */
export function BulkCallStatusDialog({ leadIds, onClose, onDone }: BulkCallStatusDialogProps) {
  const [callStatusId, setCallStatusId] = useState('')
  const [error, setError] = useState<string | null>(null)
  const { data: statusesPage, isLoading: statusesLoading } = useListLeadCallStatusesQuery({
    isActive: true,
  })
  const statuses = (statusesPage?.items ?? []).filter((item) => item.code !== JD_RECEIVED_CODE)
  const [bulkChange, state] = useBulkChangeLeadCallStatusMutation()
  const [callbackDate, setCallbackDate] = useState('')
  const count = leadIds.length
  const needsCallback =
    statuses.find((item) => item.id === callStatusId)?.code === FUTURE_HIRING_CODE

  async function handleSave() {
    if (!callStatusId) {
      setError('Choose the new status.')
      return
    }
    if (needsCallback && !callbackDate) {
      setError(CALLBACK_DATE_REQUIRED)
      return
    }
    setError(null)
    try {
      const result = await bulkChange({
        leadIds,
        callStatusId,
        callbackDate: needsCallback ? callbackDate : undefined,
      }).unwrap()
      const name = statuses.find((item) => item.id === callStatusId)?.name ?? 'the new status'
      onDone?.(
        `${result.updated} lead${result.updated === 1 ? '' : 's'} set to ${name}` +
          (result.skipped > 0 ? ` (${result.skipped} skipped — not yours)` : ''),
      )
      onClose()
    } catch (cause) {
      setError(getApiErrorMessage(cause, 'Could not change the status.'))
    }
  }

  return (
    <PayrollDialogRoot open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <PayrollDialogPortal>
        <PayrollDialogOverlay />
        <PayrollDialogContent size="sm" className={cn('flex flex-col p-0', LEADS_DIALOG_SHELL)}>
          <div className={LEADS_DIALOG_HEADER_BAND}>
            <PayrollDialogHeader
              title="Change status"
              description={`Set the same call status on ${count} selected lead${count === 1 ? '' : 's'}.`}
            />
          </div>
          <PayrollDialogBody className="space-y-3">
            {error ? <p className="text-sm text-hrms-danger">{error}</p> : null}
            <div>
              <Label htmlFor="bulk-call-status">New status</Label>
              <select
                id="bulk-call-status"
                className={selectClass}
                value={callStatusId}
                disabled={statusesLoading || state.isLoading}
                onChange={(event) => setCallStatusId(event.target.value)}
              >
                <option value="">{statusesLoading ? 'Loading…' : 'Select status'}</option>
                {statuses.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </div>
            {needsCallback ? (
              <CallbackDateField
                id="bulk-callback-date"
                value={callbackDate}
                onChange={setCallbackDate}
                disabled={state.isLoading}
              />
            ) : null}
            <p className="text-xs text-hrms-text-secondary">
              JD Received is set one lead at a time so the JD can be attached.
            </p>
          </PayrollDialogBody>
          <PayrollDialogFooter>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" disabled={state.isLoading} onClick={onClose}>
                Cancel
              </Button>
              <Button
                type="button"
                disabled={
                  state.isLoading || !callStatusId || count === 0 || (needsCallback && !callbackDate)
                }
                onClick={() => void handleSave()}
              >
                {state.isLoading ? 'Saving…' : `Update ${count} lead${count === 1 ? '' : 's'}`}
              </Button>
            </div>
          </PayrollDialogFooter>
          <PayrollDialogCloseButton />
        </PayrollDialogContent>
      </PayrollDialogPortal>
    </PayrollDialogRoot>
  )
}

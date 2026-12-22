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

import { useListLeadCallStatusesQuery } from '../api/leadCallStatusesApi'
import { useChangeLeadCallStatusMutation } from '../api/leadsApi'
import type { LeadJdDraft } from '../api/leadsApi.types'
import type { Lead } from '../types/lead'
import { CALLBACK_DATE_REQUIRED, FUTURE_HIRING_CODE } from '../utils/leadCallback'
import { leadCompanyLabel } from '../utils/leadDisplay'
import { LeadJdFields } from './jd/LeadJdFields'
import { CallbackDateField } from './shared/CallbackDateField'
import { EMPTY_JD_DRAFT, JD_RECEIVED_CODE, jdDraftHasContent } from './jd/leadJdUtils'
import { LEADS_DIALOG_HEADER_BAND, LEADS_DIALOG_SHELL } from './shared/leadsUi'

const selectClass =
  'mt-1 h-10 w-full rounded-xl border border-hrms-border bg-white px-3 text-sm text-hrms-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hrms-focus'

type LeadChangeStatusDialogProps = {
  lead: Lead
  onClose: () => void
}

/** Change a lead's call status. "JD Received" asks for the JD in the same step. Mount only while open. */
export function LeadChangeStatusDialog({ lead, onClose }: LeadChangeStatusDialogProps) {
  const { data: statusesPage, isLoading } = useListLeadCallStatusesQuery({ isActive: true })
  const statuses = statusesPage?.items ?? []
  const [callStatusId, setCallStatusId] = useState(lead.callStatusId ?? '')
  const [draft, setDraft] = useState<LeadJdDraft>(EMPTY_JD_DRAFT)
  const [error, setError] = useState<string | null>(null)
  const [changeStatus, changeState] = useChangeLeadCallStatusMutation()

  const [callbackDate, setCallbackDate] = useState(lead.callbackDate ?? '')

  const target = statuses.find((status) => status.id === callStatusId)
  const needsJd = target?.code === JD_RECEIVED_CODE
  const needsCallback = target?.code === FUTURE_HIRING_CODE
  const jdRequired = needsJd && (lead.jdCount ?? 0) === 0
  const unchanged =
    callStatusId === (lead.callStatusId ?? '') &&
    !jdDraftHasContent(draft) &&
    (!needsCallback || callbackDate === (lead.callbackDate ?? ''))

  async function handleSave() {
    if (!callStatusId) {
      setError('Select a status.')
      return
    }
    if (needsCallback && !callbackDate) {
      setError(CALLBACK_DATE_REQUIRED)
      return
    }
    if (jdRequired && !jdDraftHasContent(draft)) {
      setError('Upload the JD file(s) or enter the JD text to mark it as JD Received.')
      return
    }
    setError(null)
    try {
      await changeStatus({
        id: lead.id,
        callStatusId,
        callbackDate: needsCallback ? callbackDate : undefined,
        jd: needsJd && jdDraftHasContent(draft) ? draft : undefined,
      }).unwrap()
      onClose()
    } catch (cause) {
      setError(getApiErrorMessage(cause, 'Could not change the status.'))
    }
  }

  return (
    <PayrollDialogRoot open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <PayrollDialogPortal>
        <PayrollDialogOverlay />
        <PayrollDialogContent
          size={needsJd ? 'md' : 'sm'}
          className={cn('flex max-h-[min(92vh,760px)] flex-col p-0', LEADS_DIALOG_SHELL)}
        >
          <div className={LEADS_DIALOG_HEADER_BAND}>
            <PayrollDialogHeader
              title="Change status"
              description={`Update the status of ${leadCompanyLabel(lead)}.`}
            />
          </div>
          <PayrollDialogBody className="min-h-0 flex-1 space-y-4 overflow-y-auto">
            {error ? <p className="text-sm text-hrms-danger">{error}</p> : null}
            <div>
              <Label htmlFor="lead-call-status">Status</Label>
              <select
                id="lead-call-status"
                className={selectClass}
                value={callStatusId}
                disabled={isLoading || changeState.isLoading}
                onChange={(event) => {
                  setError(null)
                  setCallStatusId(event.target.value)
                }}
              >
                <option value="">{isLoading ? 'Loading…' : 'Select status'}</option>
                {statuses.map((status) => (
                  <option key={status.id} value={status.id}>
                    {status.name}
                  </option>
                ))}
              </select>
            </div>
            {needsCallback ? (
              <CallbackDateField
                id="status-callback-date"
                value={callbackDate}
                onChange={(value) => {
                  setError(null)
                  setCallbackDate(value)
                }}
                disabled={changeState.isLoading}
              />
            ) : null}
            {needsJd ? (
              <div className="space-y-2 rounded-xl border border-[#A7F3D0] bg-[#F0FDF9] p-3">
                <p className="text-sm text-[#047857]">
                  {jdRequired
                    ? 'Upload the JD files or paste the JD text to mark this lead as JD Received.'
                    : `This lead already has ${lead.jdCount} JD${lead.jdCount === 1 ? '' : 's'}. You can add another one (optional).`}
                </p>
                <LeadJdFields
                  idPrefix="status-jd"
                  value={draft}
                  onChange={setDraft}
                  onError={setError}
                  disabled={changeState.isLoading}
                />
              </div>
            ) : null}
          </PayrollDialogBody>
          <PayrollDialogFooter>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={changeState.isLoading}
                onClick={onClose}
              >
                Cancel
              </Button>
              <Button
                type="button"
                disabled={
                  changeState.isLoading ||
                  !callStatusId ||
                  unchanged ||
                  (needsCallback && !callbackDate) ||
                  (jdRequired && !jdDraftHasContent(draft))
                }
                onClick={() => void handleSave()}
              >
                {changeState.isLoading ? 'Saving…' : 'Save status'}
              </Button>
            </div>
          </PayrollDialogFooter>
          <PayrollDialogCloseButton />
        </PayrollDialogContent>
      </PayrollDialogPortal>
    </PayrollDialogRoot>
  )
}

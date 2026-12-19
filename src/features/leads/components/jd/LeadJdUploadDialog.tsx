import { useState } from 'react'

import { Button } from '@/components/ui/button'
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

import { useAddLeadJdMutation } from '../../api/leadsApi'
import type { LeadJdDraft } from '../../api/leadsApi.types'
import type { Lead } from '../../types/lead'
import { leadCompanyLabel } from '../../utils/leadDisplay'
import { LEADS_DIALOG_HEADER_BAND, LEADS_DIALOG_SHELL } from '../shared/leadsUi'
import { LeadJdFields } from './LeadJdFields'
import { LeadJdList } from './LeadJdList'
import { EMPTY_JD_DRAFT, jdDraftHasContent } from './leadJdUtils'

type LeadJdUploadDialogProps = {
  lead: Lead
  onClose: () => void
}

/** Add a JD (files and/or text) to a lead. Mount only while open. */
export function LeadJdUploadDialog({ lead, onClose }: LeadJdUploadDialogProps) {
  const [draft, setDraft] = useState<LeadJdDraft>(EMPTY_JD_DRAFT)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [addJd, addState] = useAddLeadJdMutation()

  async function handleUpload() {
    if (!jdDraftHasContent(draft)) {
      setError('Attach at least one file or enter the JD text.')
      return
    }
    setError(null)
    try {
      await addJd({ id: lead.id, jd: draft }).unwrap()
      setDraft(EMPTY_JD_DRAFT)
      setSaved(true)
    } catch (cause) {
      setError(getApiErrorMessage(cause, 'Could not upload the JD.'))
    }
  }

  return (
    <PayrollDialogRoot open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <PayrollDialogPortal>
        <PayrollDialogOverlay />
        <PayrollDialogContent
          size="md"
          className={cn('flex max-h-[min(92vh,760px)] flex-col p-0', LEADS_DIALOG_SHELL)}
        >
          <div className={LEADS_DIALOG_HEADER_BAND}>
            <PayrollDialogHeader
              title="Upload JD"
              description={`Add JD files or text for ${leadCompanyLabel(lead)}.`}
            />
          </div>
          <PayrollDialogBody className="min-h-0 flex-1 space-y-4 overflow-y-auto">
            {error ? <p className="text-sm text-hrms-danger">{error}</p> : null}
            {saved ? <p className="text-sm text-emerald-700">JD uploaded.</p> : null}
            <LeadJdFields
              idPrefix="jd-upload"
              value={draft}
              onChange={(next) => {
                setSaved(false)
                setDraft(next)
              }}
              onError={setError}
              disabled={addState.isLoading}
            />
            <div className="border-t border-hrms-border pt-3">
              <p className="mb-2 text-sm font-semibold text-hrms-navy">Received JDs</p>
              <LeadJdList leadId={lead.id} canEdit />
            </div>
          </PayrollDialogBody>
          <PayrollDialogFooter>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" disabled={addState.isLoading} onClick={onClose}>
                Close
              </Button>
              <Button
                type="button"
                disabled={addState.isLoading || !jdDraftHasContent(draft)}
                onClick={() => void handleUpload()}
              >
                {addState.isLoading ? 'Uploading…' : 'Upload JD'}
              </Button>
            </div>
          </PayrollDialogFooter>
          <PayrollDialogCloseButton />
        </PayrollDialogContent>
      </PayrollDialogPortal>
    </PayrollDialogRoot>
  )
}

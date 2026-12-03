import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { getApiErrorMessage } from '@/services/api/errors'
import { cn } from '@/lib/utils'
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

import { useBulkUploadLeadsMutation } from '../api/leadsApi'
import {
  LEADS_DIALOG_HEADER_BAND,
  LEADS_DIALOG_SHELL,
} from './shared/leadsUi'

type LeadBulkUploadDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onDone?: () => void
}

export function LeadBulkUploadDialog({
  open,
  onOpenChange,
  onDone,
}: LeadBulkUploadDialogProps) {
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [summary, setSummary] = useState<string | null>(null)
  const [bulkUpload, { isLoading }] = useBulkUploadLeadsMutation()

  async function handleUpload() {
    if (!file) {
      setError('Choose a CSV or XLSX file first.')
      return
    }
    setError(null)
    setSummary(null)
    try {
      const form = new FormData()
      form.append('file', file)
      const result = await bulkUpload(form).unwrap()
      setSummary(
        `Created ${result.created}, skipped duplicates ${result.skippedDuplicates}, row issues ${result.errors.length}.`,
      )
      onDone?.()
    } catch (cause) {
      setError(getApiErrorMessage(cause, 'Bulk upload failed'))
    }
  }

  return (
    <PayrollDialogRoot
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next)
        if (!next) {
          setFile(null)
          setError(null)
          setSummary(null)
        }
      }}
    >
      <PayrollDialogPortal>
        <PayrollDialogOverlay />
        <PayrollDialogContent
          size="md"
          className={cn('flex max-h-[min(90vh,640px)] flex-col p-0', LEADS_DIALOG_SHELL)}
        >
          <div className={LEADS_DIALOG_HEADER_BAND}>
            <PayrollDialogHeader
              title="Bulk upload leads"
              description="Upload CSV or XLSX with email, phone, company, position, vacancy, remarks, call status."
            />
          </div>
          <PayrollDialogBody className="space-y-3">
            {error ? <p className="text-sm text-hrms-danger">{error}</p> : null}
            {summary ? (
              <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
                {summary}
              </p>
            ) : null}
            <input
              type="file"
              accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </PayrollDialogBody>
          <PayrollDialogFooter>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Close
              </Button>
              <Button type="button" disabled={isLoading || !file} onClick={() => void handleUpload()}>
                {isLoading ? 'Uploading…' : 'Upload'}
              </Button>
            </div>
          </PayrollDialogFooter>
          <PayrollDialogCloseButton />
        </PayrollDialogContent>
      </PayrollDialogPortal>
    </PayrollDialogRoot>
  )
}

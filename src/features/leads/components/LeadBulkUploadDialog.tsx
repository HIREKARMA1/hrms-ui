import { Download, FileSpreadsheet, Upload } from 'lucide-react'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { downloadBlob } from '@/features/payroll/utils/downloadBlob'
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

import { useBulkUploadLeadsMutation, useDownloadLeadBulkTemplateMutation } from '../api/leadsApi'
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
  const [downloadTemplate, { isLoading: downloading }] = useDownloadLeadBulkTemplateMutation()

  async function handleTemplate() {
    setError(null)
    try {
      const blob = await downloadTemplate().unwrap()
      downloadBlob(blob, 'leads-upload-template.xlsx')
    } catch (cause) {
      setError(getApiErrorMessage(cause, 'Could not download the template'))
    }
  }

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
              description="Upload CSV or XLSX. Company Name and Phone Number are required; other columns are optional."
            />
          </div>
          <PayrollDialogBody className="space-y-3">
            <div className="flex flex-col gap-2 rounded-lg border border-hrms-border bg-hrms-muted-bg/40 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-hrms-text-secondary">
                Use the template headers. Uploaded leads go to the unassigned pool.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="shrink-0"
                disabled={downloading}
                onClick={() => void handleTemplate()}
              >
                <Download className="size-3.5" aria-hidden />
                {downloading ? 'Downloading…' : 'Download template'}
              </Button>
            </div>
            {error ? <p className="text-sm text-hrms-danger">{error}</p> : null}
            {summary ? (
              <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
                {summary}
              </p>
            ) : null}
            <label
              className={cn(
                'flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors focus-within:ring-2 focus-within:ring-hrms-focus',
                file
                  ? 'border-hrms-lavender-border bg-hrms-lavender/30'
                  : 'border-hrms-border bg-white hover:bg-hrms-muted-bg/40',
              )}
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-hrms-lavender text-hrms-primary">
                {file ? (
                  <FileSpreadsheet className="h-5 w-5" aria-hidden />
                ) : (
                  <Upload className="h-5 w-5" aria-hidden />
                )}
              </span>
              {file ? (
                <>
                  <span className="max-w-full truncate text-sm font-semibold text-hrms-navy">
                    {file.name}
                  </span>
                  <span className="text-xs text-hrms-text-secondary">Click to choose another file</span>
                </>
              ) : (
                <>
                  <span className="text-sm font-semibold text-hrms-navy">Choose file to upload</span>
                  <span className="text-xs text-hrms-text-secondary">CSV or XLSX, up to 5 MB</span>
                </>
              )}
              <input
                type="file"
                className="sr-only"
                accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
            </label>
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

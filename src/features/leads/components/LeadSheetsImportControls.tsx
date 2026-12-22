import { Upload } from 'lucide-react'
import { useState } from 'react'

import { useOptionalFeatureAccess } from '@/features/rbac/hooks/useFeatureAccess'
import { cn } from '@/lib/utils'

import { LEADS_TOOLBAR_BTN } from './shared/leadsUi'
import { LeadBulkUploadDialog } from './LeadBulkUploadDialog'

// Google Sheets import is retired; leads now come in through bulk upload only.
// import { CloudDownload } from 'lucide-react'
// import { ToastBanner, useToast } from '@/hooks/useToast'
// import { getApiErrorMessage } from '@/services/api/errors'
// import {
//   useImportLeadsFromSheetsMutation,
//   useListLeadSheetSyncLogsQuery,
// } from '../api/leadsApi'

const OVERVIEW_BTN =
  'inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-[10px] border border-[#E2E6EF] bg-white px-3 text-sm font-semibold text-[#17213A] transition-colors duration-150 hover:bg-[#F3F4F8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] focus-visible:ring-offset-2 disabled:opacity-60 sm:w-auto sm:px-4'

type LeadSheetsImportControlsProps = {
  className?: string
  onDone?: () => void
  /** `toolbar` matches list filter bar height; `overview` keeps taller quick-action buttons. */
  variant?: 'toolbar' | 'overview'
  /** When true, last-sync text is omitted (parent can render it via `meta`). */
  hideSyncMeta?: boolean
}

export function LeadSheetsImportControls({
  className,
  onDone,
  variant = 'overview',
}: LeadSheetsImportControlsProps) {
  const { canAccess } = useOptionalFeatureAccess()
  const canBulk = canAccess('leads.bulk')
  const [bulkOpen, setBulkOpen] = useState(false)

  // const canImport = canAccess('leads.import')
  // const { message, toast } = useToast()
  // const [importSheets, { isLoading: importing }] = useImportLeadsFromSheetsMutation()
  // const { data: logs } = useListLeadSheetSyncLogsQuery({ limit: 2 }, { skip: !canImport })

  if (!canBulk) return null

  const btnClass = variant === 'toolbar' ? LEADS_TOOLBAR_BTN : OVERVIEW_BTN

  return (
    <span
      className={cn(
        'grid w-full min-w-0 grid-cols-2 gap-2 sm:inline-flex sm:w-auto sm:flex-wrap sm:items-center',
        className,
      )}
    >
      <button type="button" className={cn(btnClass, 'min-w-0')} onClick={() => setBulkOpen(true)}>
        <Upload className="h-4 w-4 shrink-0" aria-hidden />
        <span className="truncate">Bulk upload</span>
      </button>
      <LeadBulkUploadDialog open={bulkOpen} onOpenChange={setBulkOpen} onDone={onDone} />
      {/*
        Import Google Sheets button (retired):
        <button
          type="button"
          className={cn(btnClass, 'min-w-0')}
          disabled={importing}
          onClick={async () => {
            const result = await importSheets({ dryRun: false, sheetKinds: ['LEADS', 'PS'] }).unwrap()
            toast(`Sheets import done — ${summary}`)
          }}
        >
          <CloudDownload className="h-4 w-4 shrink-0" aria-hidden />
          Import Google Sheets
        </button>
      */}
    </span>
  )
}

/** Last Google Sheets sync text; hidden now that the Sheets import is retired. */
export function LeadSheetsSyncMeta() {
  return null
}

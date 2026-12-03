import { CloudDownload, Upload } from 'lucide-react'
import { useState } from 'react'

import { ToastBanner, useToast } from '@/hooks/useToast'
import { useOptionalFeatureAccess } from '@/features/rbac/hooks/useFeatureAccess'
import { getApiErrorMessage } from '@/services/api/errors'
import { cn } from '@/lib/utils'

import {
  useImportLeadsFromSheetsMutation,
  useListLeadSheetSyncLogsQuery,
} from '../api/leadsApi'
import { LEADS_TOOLBAR_BTN } from './shared/leadsUi'
import { LeadBulkUploadDialog } from './LeadBulkUploadDialog'

const OVERVIEW_BTN =
  'inline-flex h-11 items-center justify-center gap-1.5 rounded-[10px] border border-[#E2E6EF] bg-white px-4 text-sm font-semibold text-[#17213A] transition-colors duration-150 hover:bg-[#F3F4F8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] focus-visible:ring-offset-2 disabled:opacity-60'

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
  hideSyncMeta = false,
}: LeadSheetsImportControlsProps) {
  const { canAccess } = useOptionalFeatureAccess()
  const canImport = canAccess('leads.import')
  const canBulk = canAccess('leads.bulk')
  const { message, toast } = useToast()
  const [bulkOpen, setBulkOpen] = useState(false)

  const [importSheets, { isLoading: importing }] = useImportLeadsFromSheetsMutation()
  const { data: logs } = useListLeadSheetSyncLogsQuery(
    { limit: 2 },
    { skip: !canImport },
  )

  if (!canImport && !canBulk) return null

  const latest = logs?.items?.[0]
  const btnClass = variant === 'toolbar' ? LEADS_TOOLBAR_BTN : OVERVIEW_BTN

  const syncMeta =
    canImport && latest ? (
      <span>
        Last sync {latest.sheetKind}: +{latest.imported}/~{latest.updated} (
        {new Date(latest.createdAt).toLocaleString()})
      </span>
    ) : null

  return (
    <>
      <ToastBanner message={message} />
      <span className={cn('inline-flex items-center gap-2', className)}>
        {canBulk ? (
          <>
            <button type="button" className={btnClass} onClick={() => setBulkOpen(true)}>
              <Upload className="h-4 w-4" aria-hidden />
              Bulk upload
            </button>
            <LeadBulkUploadDialog
              open={bulkOpen}
              onOpenChange={setBulkOpen}
              onDone={onDone}
            />
          </>
        ) : null}
        {canImport ? (
          <button
            type="button"
            className={btnClass}
            disabled={importing}
            onClick={() => {
              void (async () => {
                try {
                  const result = await importSheets({
                    dryRun: false,
                    sheetKinds: ['LEADS', 'PS'],
                  }).unwrap()
                  const summary = result.results
                    .map(
                      (r) =>
                        `${r.sheetKind}: +${r.imported}/~${r.updated}/skip${r.skipped}/err${r.errors}`,
                    )
                    .join('; ')
                  toast(`Sheets import done — ${summary}`)
                  onDone?.()
                } catch (cause) {
                  toast(getApiErrorMessage(cause, 'Sheets import failed'))
                }
              })()
            }}
          >
            <CloudDownload className="h-4 w-4" aria-hidden />
            {importing ? 'Importing…' : 'Import Google Sheets'}
          </button>
        ) : null}
        {!hideSyncMeta ? syncMeta : null}
      </span>
    </>
  )
}

export function LeadSheetsSyncMeta({ className }: { className?: string }) {
  const { canAccess } = useOptionalFeatureAccess()
  const canImport = canAccess('leads.import')
  const { data: logs } = useListLeadSheetSyncLogsQuery(
    { limit: 2 },
    { skip: !canImport },
  )
  const latest = logs?.items?.[0]
  if (!canImport || !latest) return null
  return (
    <span className={className}>
      Last sync {latest.sheetKind}: +{latest.imported}/~{latest.updated} (
      {new Date(latest.createdAt).toLocaleString()})
    </span>
  )
}

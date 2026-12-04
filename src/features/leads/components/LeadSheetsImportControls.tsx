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
    canImport && latest
      ? `Last sync ${latest.sheetKind}: +${latest.imported}/~${latest.updated} (${new Date(latest.createdAt).toLocaleString()})`
      : null

  return (
    <>
      <ToastBanner message={message} />
      <span
        className={cn(
          'flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto',
          className,
        )}
      >
        {canBulk ? (
          <>
            <button
              type="button"
              className={cn(btnClass, 'min-w-0 flex-1 sm:flex-none')}
              onClick={() => setBulkOpen(true)}
            >
              <Upload className="h-4 w-4 shrink-0" aria-hidden />
              <span className="truncate">Bulk upload</span>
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
            className={cn(btnClass, 'min-w-0 flex-1 sm:flex-none')}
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
            <CloudDownload className="h-4 w-4 shrink-0" aria-hidden />
            <span className="truncate">
              {importing ? 'Importing…' : (
                <>
                  <span className="sm:hidden">Import sheets</span>
                  <span className="hidden sm:inline">Import Google Sheets</span>
                </>
              )}
            </span>
          </button>
        ) : null}
        {!hideSyncMeta && syncMeta ? (
          <span className="basis-full text-[11px] leading-snug text-[#667085] sm:basis-auto sm:text-xs">
            {syncMeta}
          </span>
        ) : null}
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

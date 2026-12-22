import { Download, FileSpreadsheet, Loader2, Upload } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { APP_BANNER_ERROR, APP_EMPTY } from '@/components/design/appUi'
import {
  LEADS_SECONDARY_BUTTON,
  LEADS_TABLE_SHELL,
  LEADS_TABLE_THEAD,
} from '@/features/leads/components/shared/leadsUi'
import { downloadBlob } from '@/features/payroll/utils/downloadBlob'
import { getApiErrorMessage } from '@/services/api/errors'
import { cn } from '@/lib/utils'

import { useLazyGetSalesLeadUploadQuery, useListSalesLeadUploadsQuery } from '../api/salesLeadsApi'
import type { SalesLeadMeta } from '../api/salesLeadsApi.types'
import { formatDateTime } from '../utils/salesLeadFormat'
import { batchReportCsv } from '../utils/uploadReport'

type Props = {
  meta: SalesLeadMeta
  basePath: string
  onUpload: () => void
  onNotify: (message: string, tone?: 'success' | 'error') => void
}

export function SalesLeadUploadHistory({ meta, basePath, onUpload, onNotify }: Props) {
  const { data = [], isLoading, isError, error } = useListSalesLeadUploadsQuery()
  const [fetchBatch] = useLazyGetSalesLeadUploadQuery()
  const [downloadingId, setDownloadingId] = useState<string | null>(null)

  async function downloadReport(id: string) {
    setDownloadingId(id)
    try {
      const batch = await fetchBatch(id, true).unwrap()
      if (!batch.errorReport.length) {
        onNotify('This upload had no errors, duplicates or warnings.')
        return
      }
      downloadBlob(batchReportCsv(batch), `${batch.fileName.replace(/\.[^.]+$/, '')}-report.csv`)
    } catch (err) {
      onNotify(getApiErrorMessage(err, 'Could not download the report.'), 'error')
    } finally {
      setDownloadingId(null)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-hrms-text-secondary">
          {meta.scope === 'all'
            ? 'All bulk uploads across the organisation.'
            : meta.scope === 'department'
              ? 'Uploads into your department and uploads made by you.'
              : 'Uploads made by you.'}
        </p>
        {meta.capabilities.bulkUpload ? (
          <Button type="button" onClick={onUpload}>
            <Upload className="size-4" aria-hidden />
            New upload
          </Button>
        ) : null}
      </div>

      {isError ? <p className={APP_BANNER_ERROR}>{getApiErrorMessage(error, 'Could not load uploads.')}</p> : null}

      {isLoading ? (
        <Skeleton className="h-64 rounded-xl" />
      ) : data.length === 0 ? (
        <div className={APP_EMPTY}>
          <FileSpreadsheet className="size-8 text-hrms-text-muted" aria-hidden />
          <p className="text-sm font-semibold text-hrms-navy">No uploads yet</p>
          <p className="text-sm text-hrms-text-secondary">
            Export the Sales sheet as CSV or Excel and upload it to import leads in bulk.
          </p>
        </div>
      ) : (
        <div className={LEADS_TABLE_SHELL}>
          <table className="w-full min-w-[940px] text-left text-sm">
            <thead className={LEADS_TABLE_THEAD}>
              <tr>
                <th className="px-4 py-2.5 font-medium">File</th>
                <th className="px-3 py-2.5 font-medium">Department</th>
                <th className="px-3 py-2.5 font-medium">Uploaded by</th>
                <th className="px-3 py-2.5 text-right font-medium">Rows</th>
                <th className="px-3 py-2.5 text-right font-medium">Imported</th>
                <th className="px-3 py-2.5 text-right font-medium">Updated</th>
                <th className="px-3 py-2.5 text-right font-medium">Duplicates</th>
                <th className="px-3 py-2.5 text-right font-medium">Errors</th>
                <th className="px-4 py-2.5 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.map((batch) => (
                <tr key={batch.id} className="border-b border-hrms-border/40 last:border-0 hover:bg-hrms-row-hover">
                  <td className="px-4 py-3">
                    <p className="max-w-[260px] truncate font-medium text-hrms-navy">{batch.fileName}</p>
                    <p className="text-xs text-hrms-text-muted">{formatDateTime(batch.createdAt)}</p>
                  </td>
                  <td className="px-3 py-3 text-hrms-text-secondary">{batch.department?.name ?? 'Organisation pool'}</td>
                  <td className="px-3 py-3 text-hrms-text-secondary">{batch.uploadedBy.name}</td>
                  <td className="px-3 py-3 text-right tabular-nums">{batch.totalRows}</td>
                  <td className="px-3 py-3 text-right font-medium text-emerald-700 tabular-nums">{batch.createdCount}</td>
                  <td className={cn('px-3 py-3 text-right tabular-nums', batch.updatedCount > 0 && 'font-medium text-sky-700')}>
                    {batch.updatedCount}
                  </td>
                  <td className={cn('px-3 py-3 text-right tabular-nums', batch.duplicateCount > 0 && 'text-amber-700')}>
                    {batch.duplicateCount}
                  </td>
                  <td className={cn('px-3 py-3 text-right tabular-nums', batch.errorCount > 0 && 'text-rose-700')}>
                    {batch.errorCount}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      {batch.createdCount > 0 && meta.capabilities.viewAll ? (
                        <Button asChild size="sm" variant="outline" className={LEADS_SECONDARY_BUTTON}>
                          <Link to={`${basePath}/all?batch=${encodeURIComponent(batch.id)}`}>View leads</Link>
                        </Button>
                      ) : null}
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className={LEADS_SECONDARY_BUTTON}
                        onClick={() => downloadReport(batch.id)}
                        disabled={downloadingId === batch.id}
                        title="Download duplicates, errors and warnings"
                      >
                        {downloadingId === batch.id ? (
                          <Loader2 className="size-4 animate-spin" aria-hidden />
                        ) : (
                          <Download className="size-4" aria-hidden />
                        )}
                        Report
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

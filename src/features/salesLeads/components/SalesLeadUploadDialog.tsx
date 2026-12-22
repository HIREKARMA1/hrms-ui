import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  FileSpreadsheet,
  Loader2,
  MinusCircle,
  RefreshCw,
  UploadCloud,
  XCircle,
} from 'lucide-react'
import { useMemo, useRef, useState, type DragEvent } from 'react'

import { Button } from '@/components/ui/button'
import { APP_BANNER_ERROR, APP_BANNER_SUCCESS, APP_BANNER_WARN } from '@/components/design/appUi'
import {
  LEADS_DIALOG_TAB_ACTIVE,
  LEADS_DIALOG_TAB_IDLE,
  LEADS_FILTER_SELECT,
  LEADS_SECONDARY_BUTTON,
  LEADS_TABLE_THEAD,
} from '@/features/leads/components/shared/leadsUi'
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
import { downloadBlob } from '@/features/payroll/utils/downloadBlob'
import { getApiErrorMessage } from '@/services/api/errors'
import { cn } from '@/lib/utils'

import {
  useCommitSalesLeadUploadMutation,
  useDownloadSalesLeadTemplateMutation,
  usePreviewSalesLeadUploadMutation,
} from '../api/salesLeadsApi'
import type {
  SalesLeadMeta,
  UploadCommitResult,
  UploadPreview,
  UploadRowResult,
} from '../api/salesLeadsApi.types'
import { SALES_LEAD_STATUS_META } from '../constants/salesLeadStatus'
import { uploadRowsReportCsv } from '../utils/uploadReport'

const MAX_BYTES = 5 * 1024 * 1024
const PREVIEW_ROW_LIMIT = 300

type RowFilter = 'all' | 'valid' | 'update' | 'unchanged' | 'duplicate' | 'error' | 'warning'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  meta: SalesLeadMeta
  onImported: (result: UploadCommitResult) => void
  onViewBatch: (batchId: string) => void
}

function duplicateText(row: UploadRowResult): string | null {
  if (!row.duplicate) return null
  const on = row.duplicate.matchReasons.join(' & ')
  if (row.duplicate.kind === 'file') return `Same ${on} as row ${row.duplicate.rowNumber}`
  return `Already exists: ${row.duplicate.fullName ?? 'lead'}${
    row.duplicate.assignedEmployeeName ? ` · owner ${row.duplicate.assignedEmployeeName}` : ''
  } (${on})`
}

function updateText(row: UploadRowResult): string | null {
  if (!row.update) return null
  const owner = row.duplicate?.assignedEmployeeName ? ` · owner ${row.duplicate.assignedEmployeeName}` : ''
  if (row.status === 'unchanged') return `Already up to date${owner}`
  const status = row.update.toStatus
    ? ` · status ${SALES_LEAD_STATUS_META[row.update.fromStatus].label} → ${SALES_LEAD_STATUS_META[row.update.toStatus].label}`
    : ''
  return `Updates ${row.update.changes.join(', ')}${status}${owner}`
}

export function SalesLeadUploadDialog({ open, onOpenChange, meta, onImported, onViewBatch }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<UploadPreview | null>(null)
  const [result, setResult] = useState<UploadCommitResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState<RowFilter>('all')
  const [dragging, setDragging] = useState(false)
  const [departmentId, setDepartmentId] = useState(meta.departmentId ?? '')

  const [runPreview, previewState] = usePreviewSalesLeadUploadMutation()
  const [commit, commitState] = useCommitSalesLeadUploadMutation()
  const [downloadTemplate, templateState] = useDownloadSalesLeadTemplateMutation()

  const isAdmin = meta.scope === 'all'

  async function pick(next: File | undefined | null) {
    if (!next) return
    setError(null)
    setResult(null)
    setPreview(null)
    const lower = next.name.toLowerCase()
    if (!lower.endsWith('.csv') && !lower.endsWith('.xlsx')) {
      setError('Only .csv or .xlsx files are accepted. Export the Google Sheet as CSV or Excel.')
      return
    }
    if (next.size > MAX_BYTES) {
      setError('The file is larger than 5 MB.')
      return
    }
    setFile(next)
    try {
      const data = await runPreview({ file: next }).unwrap()
      setPreview(data)
      setFilter(data.summary.errors || data.summary.duplicates || data.summary.updates ? 'all' : 'valid')
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not read this file.'))
    }
  }

  async function handleTemplate() {
    try {
      const blob = await downloadTemplate().unwrap()
      downloadBlob(blob, 'sales-leads-template.xlsx')
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not download the template.'))
    }
  }

  async function handleCommit() {
    if (!file) return
    setError(null)
    try {
      const data = await commit({ file, departmentId: isAdmin ? departmentId || undefined : undefined }).unwrap()
      setResult(data)
      onImported(data)
    } catch (err) {
      setError(getApiErrorMessage(err, 'Import failed.'))
    }
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    setDragging(false)
    void pick(event.dataTransfer.files?.[0])
  }

  const rows = useMemo(() => {
    if (!preview) return []
    if (filter === 'all') return preview.rows
    if (filter === 'warning') return preview.rows.filter((row) => row.warnings.length > 0)
    return preview.rows.filter((row) => row.status === filter)
  }, [preview, filter])

  const issueRows = useMemo(
    () =>
      preview?.rows.filter(
        (row) => row.status === 'duplicate' || row.status === 'error' || row.warnings.length > 0,
      ) ?? [],
    [preview],
  )

  const busy = previewState.isLoading || commitState.isLoading
  const actionable = preview ? preview.summary.valid + preview.summary.updates : 0

  function commitLabel() {
    if (!preview) return 'Import'
    const { valid, updates } = preview.summary
    const parts = [
      valid ? `${valid} new` : null,
      updates ? `update ${updates}` : null,
    ].filter(Boolean)
    if (!parts.length) return 'Nothing to import'
    return valid ? `Import ${parts.join(' & ')}` : `Update ${updates} lead${updates === 1 ? '' : 's'}`
  }

  return (
    <PayrollDialogRoot open={open} onOpenChange={(next) => (!commitState.isLoading ? onOpenChange(next) : null)}>
      <PayrollDialogPortal>
        <PayrollDialogOverlay />
        <PayrollDialogContent size="md" className="max-w-5xl">
          <PayrollDialogHeader
            title="Bulk upload sales leads"
            description="Upload the Sales sheet exported as CSV or Excel. Rows are validated and checked for duplicates before anything is saved."
          />
          <PayrollDialogCloseButton />
          <PayrollDialogBody>
            {error ? <p className={APP_BANNER_ERROR}>{error}</p> : null}

            {result ? (
              <div className="space-y-4">
                <div className={APP_BANNER_SUCCESS}>
                  <p className="flex items-center gap-2 font-semibold">
                    <CheckCircle2 className="size-4" aria-hidden />
                    Imported {result.created} new lead{result.created === 1 ? '' : 's'} and updated {result.updated}{' '}
                    from {preview?.fileName}
                  </p>
                  <p className="mt-1 text-xs">
                    {result.summary.unchanged} already up to date · {result.summary.duplicates} duplicates skipped · {result.summary.errors} rows with errors ·{' '}
                    {result.summary.withWarnings} rows imported with warnings
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {result.created > 0 ? (
                    <Button
                      type="button"
                      onClick={() => {
                        onViewBatch(result.batchId)
                        onOpenChange(false)
                      }}
                    >
                      View imported leads
                    </Button>
                  ) : null}
                  {result.report.length ? (
                    <Button
                      type="button"
                      variant="outline"
                      className={LEADS_SECONDARY_BUTTON}
                      onClick={() =>
                        downloadBlob(uploadRowsReportCsv(result.report), `upload-report-${result.batchId}.csv`)
                      }
                    >
                      <Download className="size-4" aria-hidden />
                      Download error report ({result.report.length})
                    </Button>
                  ) : null}
                  <Button
                    type="button"
                    variant="outline"
                    className={LEADS_SECONDARY_BUTTON}
                    onClick={() => {
                      setFile(null)
                      setPreview(null)
                      setResult(null)
                    }}
                  >
                    Upload another file
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <div
                  onDragOver={(e) => {
                    e.preventDefault()
                    setDragging(true)
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={onDrop}
                  className={cn(
                    'flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed px-6 py-6 text-center transition-colors sm:flex-row sm:text-left',
                    dragging ? 'border-hrms-primary bg-hrms-muted-bg/60' : 'border-hrms-border bg-hrms-page/60',
                  )}
                >
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white text-hrms-primary shadow-sm">
                    {previewState.isLoading ? (
                      <Loader2 className="size-5 animate-spin" aria-hidden />
                    ) : file ? (
                      <FileSpreadsheet className="size-5" aria-hidden />
                    ) : (
                      <UploadCloud className="size-5" aria-hidden />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-hrms-navy">
                      {file ? file.name : 'Drop a .csv or .xlsx file here'}
                    </p>
                    <p className="text-xs text-hrms-text-secondary">
                      {previewState.isLoading
                        ? 'Validating rows…'
                        : 'Columns: NAME, EMAIL, COLLAGE, CONTACT NO, DEGREE, PASSOUT YEAR, ROLES, REMARKS, CALLS MADE BY, ADDITIONAL REMARKS, EMPLOYEE CODE · max 5,000 rows / 5 MB'}
                    </p>
                    {!previewState.isLoading ? (
                      <p className="mt-0.5 text-xs text-hrms-text-muted">
                        {meta.scope === 'assigned'
                          ? 'Every lead you upload is tagged with your name; the EMPLOYEE CODE column can be left empty.'
                          : 'Put each employee’s code in EMPLOYEE CODE so their name shows against the lead after upload.'}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex shrink-0 flex-wrap justify-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className={LEADS_SECONDARY_BUTTON}
                      onClick={handleTemplate}
                      disabled={templateState.isLoading}
                    >
                      <Download className="size-4" aria-hidden />
                      Template
                    </Button>
                    <Button type="button" size="sm" onClick={() => inputRef.current?.click()} disabled={busy}>
                      {file ? 'Choose another file' : 'Choose file'}
                    </Button>
                  </div>
                  <input
                    ref={inputRef}
                    type="file"
                    accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                    className="hidden"
                    onChange={(e) => {
                      void pick(e.target.files?.[0])
                      e.target.value = ''
                    }}
                  />
                </div>

                {preview ? (
                  <>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                      <SummaryTile label="Rows found" value={preview.summary.totalRows} />
                      <SummaryTile label="New leads" value={preview.summary.valid} tone="success" />
                      <SummaryTile label="Will update" value={preview.summary.updates} tone="info" />
                      <SummaryTile label="Duplicates" value={preview.summary.duplicates} tone="warning" />
                      <SummaryTile label="Errors" value={preview.summary.errors} tone="error" />
                    </div>

                    {preview.missingColumns.length ? (
                      <p className={APP_BANNER_WARN}>
                        Columns not found in the file (those fields stay empty):{' '}
                        <span className="font-medium">{preview.missingColumns.join(', ')}</span>
                      </p>
                    ) : null}

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap gap-1.5" role="tablist">
                        {(
                          [
                            ['all', `All (${preview.summary.totalRows})`],
                            ['valid', `New (${preview.summary.valid})`],
                            ['update', `Updates (${preview.summary.updates})`],
                            ['unchanged', `Unchanged (${preview.summary.unchanged})`],
                            ['duplicate', `Duplicates (${preview.summary.duplicates})`],
                            ['error', `Errors (${preview.summary.errors})`],
                            ['warning', `Warnings (${preview.summary.withWarnings})`],
                          ] as const
                        ).map(([id, label]) => (
                          <button
                            key={id}
                            type="button"
                            role="tab"
                            aria-selected={filter === id}
                            onClick={() => setFilter(id)}
                            className={filter === id ? LEADS_DIALOG_TAB_ACTIVE : LEADS_DIALOG_TAB_IDLE}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                      {issueRows.length ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className={LEADS_SECONDARY_BUTTON}
                          onClick={() =>
                            downloadBlob(
                              uploadRowsReportCsv(issueRows),
                              `${preview.fileName.replace(/\.[^.]+$/, '')}-issues.csv`,
                            )
                          }
                        >
                          <Download className="size-4" aria-hidden />
                          Error report
                        </Button>
                      ) : null}
                    </div>

                    <div className="max-h-[38vh] overflow-auto rounded-xl border border-hrms-border">
                      <table className="w-full min-w-[900px] text-left text-sm">
                        <thead className={cn(LEADS_TABLE_THEAD, 'sticky top-0 z-10')}>
                          <tr>
                            <th className="px-3 py-2 font-medium">Row</th>
                            <th className="px-3 py-2 font-medium">Name</th>
                            <th className="px-3 py-2 font-medium">Contact</th>
                            <th className="px-3 py-2 font-medium">College / Degree</th>
                            <th className="px-3 py-2 font-medium">Employee</th>
                            <th className="px-3 py-2 font-medium">Result</th>
                            <th className="px-3 py-2 font-medium">Issues</th>
                          </tr>
                        </thead>
                        <tbody>
                          {rows.slice(0, PREVIEW_ROW_LIMIT).map((row) => (
                            <tr key={row.rowNumber} className="border-b border-hrms-border/40 align-top last:border-0">
                              <td className="px-3 py-2 text-hrms-text-muted tabular-nums">{row.rowNumber}</td>
                              <td className="px-3 py-2 font-medium text-hrms-navy">{row.data.fullName || '—'}</td>
                              <td className="px-3 py-2 text-xs text-hrms-text-secondary">
                                <div>{row.data.phone || '—'}</div>
                                <div className="max-w-[200px] truncate">{row.data.email}</div>
                              </td>
                              <td className="px-3 py-2 text-xs text-hrms-text-secondary">
                                <div className="max-w-[220px] truncate">{row.data.college || '—'}</div>
                                <div>
                                  {[row.data.degree, row.data.passoutYear].filter(Boolean).join(' · ')}
                                </div>
                              </td>
                              <td className="px-3 py-2 text-xs">
                                {row.sheetEmployee ? (
                                  <>
                                    <div className="font-medium text-hrms-navy">{row.sheetEmployee.name}</div>
                                    <div className="text-hrms-text-muted">{row.sheetEmployee.employeeCode}</div>
                                  </>
                                ) : row.data.employeeCode ? (
                                  <span className="text-amber-700">{row.data.employeeCode} (not matched)</span>
                                ) : (
                                  <span className="text-hrms-text-muted">—</span>
                                )}
                              </td>
                              <td className="px-3 py-2">
                                <RowStatus row={row} />
                              </td>
                              <td className="px-3 py-2 text-xs">
                                {row.status === 'update' || row.status === 'unchanged' ? (
                                  <p className={row.status === 'update' ? 'text-sky-800' : 'text-hrms-text-secondary'}>
                                    {updateText(row)}
                                  </p>
                                ) : row.status === 'duplicate' ? (
                                  <p className="text-amber-800">{row.errors.join('; ') || duplicateText(row)}</p>
                                ) : (
                                  row.errors.map((message) => (
                                    <p key={message} className="text-rose-700">{message}</p>
                                  ))
                                )}
                                {row.warnings.map((message) => (
                                  <p key={message} className="text-hrms-text-secondary">{message}</p>
                                ))}
                              </td>
                            </tr>
                          ))}
                          {rows.length === 0 ? (
                            <tr>
                              <td colSpan={6} className="px-3 py-6 text-center text-sm text-hrms-text-secondary">
                                No rows in this view.
                              </td>
                            </tr>
                          ) : null}
                        </tbody>
                      </table>
                    </div>
                    {rows.length > PREVIEW_ROW_LIMIT ? (
                      <p className="text-xs text-hrms-text-muted">
                        Showing the first {PREVIEW_ROW_LIMIT} of {rows.length} rows. Download the error report for
                        the full list of issues.
                      </p>
                    ) : null}
                  </>
                ) : null}
              </>
            )}
          </PayrollDialogBody>
          {!result ? (
            <PayrollDialogFooter className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              {isAdmin && preview ? (
                <label className="flex items-center gap-2 text-sm text-hrms-navy">
                  <span className="shrink-0 font-medium">Department</span>
                  <select
                    className={LEADS_FILTER_SELECT}
                    value={departmentId}
                    onChange={(e) => setDepartmentId(e.target.value)}
                  >
                    <option value="">Organisation pool (no department)</option>
                    {meta.departments.map((department) => (
                      <option key={department.id} value={department.id}>
                        {department.name}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <span className="text-xs text-hrms-text-muted">
                  {preview && meta.scope === 'department'
                    ? 'Leads are added to your department as unassigned.'
                    : preview && meta.scope === 'assigned'
                      ? 'Leads are added to your list and to your department as unassigned until your manager assigns them.'
                      : ''}
                </span>
              )}
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className={LEADS_SECONDARY_BUTTON}
                  onClick={() => onOpenChange(false)}
                  disabled={commitState.isLoading}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  onClick={handleCommit}
                  disabled={!preview || actionable === 0 || busy}
                >
                  {commitState.isLoading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
                  {commitLabel()}
                </Button>
              </div>
            </PayrollDialogFooter>
          ) : null}
        </PayrollDialogContent>
      </PayrollDialogPortal>
    </PayrollDialogRoot>
  )
}

function SummaryTile({
  label,
  value,
  tone,
}: {
  label: string
  value: number
  tone?: 'success' | 'info' | 'warning' | 'error'
}) {
  return (
    <div className="rounded-xl border border-hrms-border bg-white px-3 py-2.5 shadow-sm">
      <p className="text-xs text-hrms-text-secondary">{label}</p>
      <p
        className={cn(
          'text-xl font-bold tabular-nums text-hrms-navy',
          tone === 'success' && value > 0 && 'text-emerald-700',
          tone === 'info' && value > 0 && 'text-sky-700',
          tone === 'warning' && value > 0 && 'text-amber-700',
          tone === 'error' && value > 0 && 'text-rose-700',
        )}
      >
        {value.toLocaleString('en-IN')}
      </p>
    </div>
  )
}

function RowStatus({ row }: { row: UploadRowResult }) {
  if (row.status === 'error') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700">
        <XCircle className="size-3.5" aria-hidden /> Error
      </span>
    )
  }
  if (row.status === 'update') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700">
        <RefreshCw className="size-3.5" aria-hidden /> Update
      </span>
    )
  }
  if (row.status === 'unchanged') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-hrms-text-muted">
        <MinusCircle className="size-3.5" aria-hidden /> Unchanged
      </span>
    )
  }
  if (row.status === 'duplicate') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
        <Copy className="size-3.5" aria-hidden /> Duplicate
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
      {row.warnings.length ? (
        <AlertTriangle className="size-3.5 text-amber-600" aria-hidden />
      ) : (
        <CheckCircle2 className="size-3.5" aria-hidden />
      )}
      New
    </span>
  )
}

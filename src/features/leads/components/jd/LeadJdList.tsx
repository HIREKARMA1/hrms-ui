import { ExternalLink, FileText, Image as ImageIcon, Trash2 } from 'lucide-react'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { useAuthenticatedUser } from '@/features/auth/hooks/useAuthenticatedUser'
import { getApiErrorMessage } from '@/services/api/errors'

import {
  useDeleteLeadJdFileMutation,
  useDeleteLeadJdMutation,
  useListLeadJdsQuery,
} from '../../api/leadsApi'
import type { LeadJd } from '../../api/leadsApi.types'
import { formatLeadDate } from '../../utils/formatLeadDate'
import { formatJdFileSize } from './leadJdUtils'

const JD_ADMIN_ROLES = new Set(['SUPER_ADMIN', 'HR_ADMIN'])

type LeadJdListProps = {
  leadId: string
  canEdit: boolean
  emptyLabel?: string
}

/** JDs already received for a lead, with file links and delete for the uploader / HR. */
export function LeadJdList({ leadId, canEdit, emptyLabel = 'No JD received yet.' }: LeadJdListProps) {
  const { user } = useAuthenticatedUser()
  const { data: jds = [], isLoading } = useListLeadJdsQuery(leadId)
  const [deleteJd, deleteJdState] = useDeleteLeadJdMutation()
  const [deleteFile, deleteFileState] = useDeleteLeadJdFileMutation()
  const [error, setError] = useState<string | null>(null)
  const busy = deleteJdState.isLoading || deleteFileState.isLoading

  const canDelete = (jd: LeadJd) =>
    canEdit &&
    (jd.createdBy.id === user?.id || (user?.roles ?? []).some((role) => JD_ADMIN_ROLES.has(role)))

  async function run(action: () => Promise<unknown>, fallback: string) {
    setError(null)
    try {
      await action()
    } catch (cause) {
      setError(getApiErrorMessage(cause, fallback))
    }
  }

  if (isLoading) return <p className="text-sm text-hrms-text-muted">Loading JDs…</p>
  if (jds.length === 0) return <p className="text-sm text-hrms-text-muted">{emptyLabel}</p>

  return (
    <div className="space-y-3">
      {error ? <p className="text-sm text-hrms-danger">{error}</p> : null}
      {jds.map((jd) => (
        <article key={jd.id} className="rounded-xl border border-hrms-border bg-white p-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-hrms-navy">{jd.title || 'JD'}</p>
              <p className="text-xs text-hrms-text-muted">
                {jd.createdBy.name} · {formatLeadDate(jd.createdAt)}
              </p>
            </div>
            {canDelete(jd) ? (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-hrms-danger hover:bg-rose-50"
                aria-label="Delete JD"
                title="Delete JD"
                disabled={busy}
                onClick={() => {
                  if (!window.confirm('Delete this JD and its files?')) return
                  void run(() => deleteJd({ id: leadId, jdId: jd.id }).unwrap(), 'Could not delete the JD.')
                }}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            ) : null}
          </div>
          {jd.text ? (
            <p className="mt-2 max-h-48 overflow-y-auto whitespace-pre-wrap rounded-lg bg-slate-50 p-2 text-sm text-hrms-text-secondary">
              {jd.text}
            </p>
          ) : null}
          {jd.files.length > 0 ? (
            <ul className="mt-2 space-y-1">
              {jd.files.map((file) => (
                <li key={file.id} className="flex items-center gap-2 text-sm">
                  {file.mimeType.startsWith('image/') ? (
                    <ImageIcon className="h-4 w-4 shrink-0 text-hrms-text-muted" />
                  ) : (
                    <FileText className="h-4 w-4 shrink-0 text-hrms-text-muted" />
                  )}
                  <a
                    href={file.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-w-0 items-center gap-1 text-[#0F766E] hover:underline"
                  >
                    <span className="truncate">{file.originalName}</span>
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                  <span className="text-xs text-hrms-text-muted">{formatJdFileSize(file.sizeBytes)}</span>
                  {canDelete(jd) && (jd.text || jd.files.length > 1) ? (
                    <button
                      type="button"
                      className="ml-auto rounded p-1 text-hrms-text-muted hover:bg-rose-50 hover:text-hrms-danger"
                      aria-label={`Remove ${file.originalName}`}
                      disabled={busy}
                      onClick={() =>
                        void run(
                          () => deleteFile({ id: leadId, jdId: jd.id, fileId: file.id }).unwrap(),
                          'Could not delete the file.',
                        )
                      }
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : null}
        </article>
      ))}
    </div>
  )
}

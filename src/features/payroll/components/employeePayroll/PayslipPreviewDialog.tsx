import { CheckCircle2, Download, Info, Send } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { getApiErrorMessage } from '@/services/api/errors'

import {
  useDiscardPayslipDraftMutation,
  useDownloadPayslipPdfMutation,
  useGetPayslipActivityQuery,
  useGetPayslipQuery,
  usePublishPayslipRevisionMutation,
  useSendPayslipToEmployeeMutation,
} from '../../api/payrollApi'
import { downloadBlob } from '../../utils/downloadBlob'
import { formatCurrency } from '../../utils/formatCurrency'
import { formatActivityTime, monthLabel } from '../../utils/payrollRecordState'
import { payslipDocumentData } from '../../utils/payslipDocumentData'
import { PayslipDocument } from '../payslip/PayslipDocument'
import { Notice, RecordDialog } from './RecordDialog'

export function PayslipPreviewDialog({
  payslipId,
  onClose,
  onEditDetails,
  showToast,
}: {
  payslipId: string
  onClose: () => void
  onEditDetails?: () => void
  showToast: (message: string) => void
}) {
  const detail = useGetPayslipQuery(payslipId)
  const activity = useGetPayslipActivityQuery(payslipId)
  const [download, downloadState] = useDownloadPayslipPdfMutation()
  const [send, sendState] = useSendPayslipToEmployeeMutation()
  const [publish, publishState] = usePublishPayslipRevisionMutation()
  const [discard, discardState] = useDiscardPayslipDraftMutation()
  const data = detail.data
  const draft = data?.draft ?? null
  const shown = data ? (draft ?? data.published) : null
  const name = data ? `${data.employee.firstName} ${data.employee.lastName}`.trim() : 'Payslip'
  const events = [...(activity.data?.items ?? [])].reverse()

  async function run(action: () => Promise<unknown>, success: string, failure: string) {
    try {
      await action()
      showToast(success)
    } catch (error) {
      showToast(getApiErrorMessage(error, failure))
    }
  }

  return (
    <RecordDialog
      title={`Payslip · ${name}`}
      description={
        data ? `${data.employee.employeeCode} · ${monthLabel(data.year, data.month)}` : 'Loading…'
      }
      size="lg"
      onClose={onClose}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Close
          </Button>
          {draft ? (
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={discardState.isLoading}
                onClick={() =>
                  void run(
                    () => discard(payslipId).unwrap(),
                    'Draft discarded.',
                    'Could not discard the draft.',
                  )
                }
              >
                Discard draft
              </Button>
              <Button
                type="button"
                disabled={publishState.isLoading}
                onClick={() =>
                  void run(
                    () => publish(payslipId).unwrap(),
                    `Revision ${draft.revisionNo} published.`,
                    'Could not publish the revision.',
                  )
                }
              >
                Publish revision {draft.revisionNo}
              </Button>
            </div>
          ) : null}
        </div>
      }
    >
      {!data ? (
        <p className="text-hrms-text-secondary">
          {detail.isError ? 'Could not load the payslip.' : 'Loading payslip…'}
        </p>
      ) : (
        <div className="grid gap-5 md:grid-cols-[360px_minmax(0,1fr)]">
          <PayslipDocument data={payslipDocumentData(data, true)} width={360} />
          <div className="flex min-w-0 flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={
                  draft
                    ? 'rounded-md bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800'
                    : 'rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700'
                }
              >
                Revision {shown?.revisionNo ?? data.publishedRevisionNo} ·{' '}
                {draft ? 'draft' : 'published'}
              </span>
              <span className="text-sm text-hrms-text-secondary">
                Net {formatCurrency(shown?.net ?? data.net)}
              </span>
            </div>
            {draft ? (
              <Notice tone="warning">
                <span className="inline-flex items-start gap-2">
                  <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                  <span>
                    This preview uses the revised numbers (was{' '}
                    {formatCurrency(data.net)}). Publish it to replace the slip the employee
                    already sees.
                  </span>
                </span>
              </Notice>
            ) : null}

            <section>
              <h3 className="mb-2 font-semibold text-hrms-navy">Slip history</h3>
              {events.length === 0 ? (
                <p className="text-hrms-text-secondary">No history yet.</p>
              ) : (
                <ul className="divide-y divide-hrms-border/60">
                  {events.map((e) => (
                    <li key={e.id} className="flex items-start justify-between gap-3 py-2">
                      <div className="flex items-start gap-2">
                        <CheckCircle2
                          className="mt-0.5 h-4 w-4 shrink-0 text-hrms-primary"
                          aria-hidden
                        />
                        <div>
                          <p className="font-semibold text-hrms-navy">{e.detail ?? e.action}</p>
                          <p className="text-xs text-hrms-text-muted">By {e.byName ?? 'System'}</p>
                        </div>
                      </div>
                      <span className="shrink-0 text-xs text-hrms-text-muted">
                        {formatActivityTime(e.at)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <div className="mt-auto flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                className="gap-2"
                disabled={downloadState.isLoading}
                onClick={() =>
                  void run(
                    async () => {
                      const file = await download({
                        id: payslipId,
                        revision: shown?.revisionNo,
                      }).unwrap()
                      downloadBlob(file.blob, file.fileName)
                    },
                    'Payslip PDF downloaded.',
                    'Could not download the PDF.',
                  )
                }
              >
                <Download className="h-4 w-4" aria-hidden />
                Download PDF
              </Button>
              <Button
                type="button"
                variant="outline"
                className="gap-2"
                disabled={sendState.isLoading || !data.published}
                title={draft ? 'Sends the published revision' : undefined}
                onClick={() =>
                  void (async () => {
                    try {
                      const result = await send(payslipId).unwrap()
                      showToast(result.message || 'Payslip sent to employee.')
                    } catch (error) {
                      showToast(getApiErrorMessage(error, 'Could not send the payslip.'))
                    }
                  })()
                }
              >
                <Send className="h-4 w-4" aria-hidden />
                Send to employee
              </Button>
              {onEditDetails ? (
                <Button type="button" variant="outline" onClick={onEditDetails}>
                  Edit details
                </Button>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </RecordDialog>
  )
}

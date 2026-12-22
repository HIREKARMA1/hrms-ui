/**
 * Create Corporate / Tax invoices (history lives on Invoice History page).
 */
import { Check, Plus, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { DatePicker } from '@/components/ui/date-picker'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { ToastBanner, useToast } from '@/hooks/useToast'
import { cn } from '@/lib/utils'
import { payrollBaseFromPathname } from '@/features/payroll/utils/payrollModuleBasePath'
import { payrollPathForTab } from '@/features/payroll/utils/payrollSectionRoutes'
import { getApiErrorMessage } from '@/services/api/errors'

import {
  useCreateInvoiceMutation,
  useListInvoiceClientsQuery,
  useUpdateInvoiceClientMutation,
  type InvoiceClient,
} from '../api/financeApi'
import { InvoiceAddClientDialog } from '../components/InvoiceAddClientDialog'
import { InvoiceBillToEditor } from '../components/InvoiceBillToEditor'
import { INVOICE_SELLER_PREVIEW } from '../constants/invoiceSellerPreview'

function formatInrPreview(n: number) {
  return `${n.toLocaleString('en-IN')}/-`
}

type InvoiceLineDraft = {
  id: string
  description: string
  amount: string
  cgst: string
  sgst: string
}

function createLineId() {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `line-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

function newInvoiceLineDraft(overrides?: Partial<Omit<InvoiceLineDraft, 'id'>>): InvoiceLineDraft {
  return {
    id: createLineId(),
    description: 'Resource deployment fee',
    amount: '50000',
    cgst: '9',
    sgst: '9',
    ...overrides,
  }
}

function lineRowTotal(line: InvoiceLineDraft): number {
  const baseAmt = Number(line.amount) || 0
  const cgstAmt = (baseAmt * (Number(line.cgst) || 0)) / 100
  const sgstAmt = (baseAmt * (Number(line.sgst) || 0)) / 100
  return Math.round((baseAmt + cgstAmt + sgstAmt) * 100) / 100
}

export function FinanceInvoicesPage() {
  const location = useLocation()
  const base = payrollBaseFromPathname(location.pathname)
  const { message: toastMessage, tone: toastTone, toast } = useToast(5000)
  const clientsQuery = useListInvoiceClientsQuery({ activeOnly: true })
  const [createInvoice, createState] = useCreateInvoiceMutation()
  const [updateClient, updateClientState] = useUpdateInvoiceClientMutation()

  const [type, setType] = useState<'CORPORATE' | 'TAX'>('CORPORATE')
  const [clientId, setClientId] = useState('')
  const [invoiceDate, setInvoiceDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [lines, setLines] = useState<InvoiceLineDraft[]>(() => [newInvoiceLineDraft()])
  const [addClientOpen, setAddClientOpen] = useState(false)
  const [removeClientTarget, setRemoveClientTarget] = useState<InvoiceClient | null>(null)

  const clients = clientsQuery.data?.items ?? []
  const selectedClient = useMemo(
    () => clients.find((c) => c.id === clientId) ?? null,
    [clients, clientId],
  )

  const invoiceTotalPreview = useMemo(
    () => Math.round(lines.reduce((sum, line) => sum + lineRowTotal(line), 0) * 100) / 100,
    [lines],
  )

  function updateLine(id: string, patch: Partial<Omit<InvoiceLineDraft, 'id'>>) {
    setLines((prev) => prev.map((line) => (line.id === id ? { ...line, ...patch } : line)))
  }

  function addLine() {
    setLines((prev) => [...prev, newInvoiceLineDraft({ description: '', amount: '' })])
  }

  function removeLine(id: string) {
    setLines((prev) => prev.filter((line) => line.id !== id))
  }

  function handleClientCreated(client: InvoiceClient) {
    setClientId(client.id)
    toast(`${client.name} added and selected for this invoice.`, 'success')
  }

  async function handleConfirmRemoveClient() {
    if (!removeClientTarget) return
    try {
      await updateClient({
        id: removeClientTarget.id,
        body: { isActive: false },
      }).unwrap()
      if (clientId === removeClientTarget.id) {
        setClientId('')
      }
      toast(`${removeClientTarget.name} removed from saved clients.`, 'success')
      setRemoveClientTarget(null)
    } catch (e) {
      toast(getApiErrorMessage(e, 'Could not remove client'), 'error')
    }
  }

  async function handleCreateInvoice() {
    if (!clientId) {
      toast('Select or add a bill-to client first.', 'error')
      return
    }
    if (!invoiceDate) {
      toast('Select an invoice date.', 'error')
      return
    }
    if (lines.length === 0) {
      toast('Add at least one line item.', 'error')
      return
    }
    const apiLines = []
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]
      const description = line.description.trim()
      const baseAmount = Number(line.amount) || 0
      if (!description) {
        toast(`Line ${i + 1}: enter a description.`, 'error')
        return
      }
      if (baseAmount <= 0) {
        toast(`Line ${i + 1}: enter a valid rate/amount.`, 'error')
        return
      }
      const cgstAmt = Math.round(((baseAmount * (Number(line.cgst) || 0)) / 100) * 100) / 100
      const sgstAmt = Math.round(((baseAmount * (Number(line.sgst) || 0)) / 100) * 100) / 100
      apiLines.push({
        description,
        amount: baseAmount,
        rate: baseAmount,
        quantity: 1,
        sortOrder: i,
        hsnSac: type === 'TAX' ? '998314' : null,
        adjustments: [
          { label: `CGST ${line.cgst}%`, amount: cgstAmt, percent: Number(line.cgst) || 0 },
          { label: `SGST ${line.sgst}%`, amount: sgstAmt, percent: Number(line.sgst) || 0 },
        ],
      })
    }
    try {
      await createInvoice({
        type,
        invoiceDate,
        clientId,
        status: 'ISSUED',
        lines: apiLines,
      }).unwrap()
      toast('Invoice created. Open Invoice History to download the PDF.', 'success')
    } catch (e) {
      toast(getApiErrorMessage(e, 'Could not create invoice'), 'error')
    }
  }

  const clientsError = clientsQuery.isError
    ? getApiErrorMessage(clientsQuery.error, 'Could not load clients (check finance permissions).')
    : null

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-navy">Invoices</h2>
          <p className="mt-1 max-w-2xl text-sm text-text-secondary">
            Fill the form in the same order as the corporate invoice PDF: invoice details, bill-to
            client, then line items and totals.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link to={payrollPathForTab('Invoice History', base)}>Invoice history</Link>
        </Button>
      </div>

      {clientsError ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {clientsError}
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(280px,340px)]">
        <div className="space-y-5">
          <section className="rounded-2xl border border-border-soft bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-teal">Invoice details</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <Label>Type</Label>
                <Select value={type} onValueChange={(v) => setType(v as 'CORPORATE' | 'TAX')}>
                  <SelectTrigger className="mt-1.5">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CORPORATE">Corporate (deployment fee)</SelectItem>
                    <SelectItem value="TAX">Tax invoice</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Date</Label>
                <div className="mt-1.5">
                  <DatePicker value={invoiceDate} onChange={setInvoiceDate} placeholder="Invoice date" />
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-border-soft bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-teal">Bill to</p>
              <Button type="button" variant="outline" size="sm" onClick={() => setAddClientOpen(true)}>
                <Plus className="h-4 w-4" /> Add client
              </Button>
            </div>

            <div className="mt-4">
              <Label>Select client</Label>
              <Select value={clientId || undefined} onValueChange={setClientId}>
                <SelectTrigger className="mt-1.5">
                  <SelectValue placeholder="Choose saved bill-to client" />
                </SelectTrigger>
                <SelectContent>
                  {clients.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {selectedClient ? (
              <InvoiceBillToEditor
                key={selectedClient.id}
                client={selectedClient}
                onSaved={(c) => toast(`Bill-to details saved for ${c.name}.`, 'success')}
              />
            ) : (
              <p className="mt-4 rounded-xl border border-dashed border-border-soft bg-slate-50/80 px-4 py-6 text-center text-sm text-text-secondary">
                Select a client or add a new one. Edit NAME, ADDRESS, GSTIN, and Place here as on the
                PDF.
              </p>
            )}

            {clients.length > 0 ? (
              <div className="mt-5">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-text-secondary">
                  Saved clients ({clients.length})
                </p>
                <ul className="max-h-48 space-y-2 overflow-y-auto pr-1">
                  {clients.map((c) => {
                    const active = c.id === clientId
                    return (
                      <li key={c.id} className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => setClientId(c.id)}
                          className={cn(
                            'flex min-w-0 flex-1 items-start gap-2 rounded-xl border px-3 py-2.5 text-left text-sm transition-colors',
                            active
                              ? 'border-teal bg-teal-soft/80 ring-1 ring-teal/30'
                              : 'border-border-soft bg-white hover:bg-muted-bg',
                          )}
                        >
                          <span
                            className={cn(
                              'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border',
                              active ? 'border-teal bg-teal text-white' : 'border-border-soft',
                            )}
                          >
                            {active ? <Check className="h-3 w-3" /> : null}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="font-semibold text-navy">{c.name}</span>
                            {c.gstin ? (
                              <span className="mt-0.5 block text-xs text-text-secondary">
                                GSTIN: {c.gstin}
                              </span>
                            ) : (
                              <span className="mt-0.5 block text-xs text-amber-700">
                                No GSTIN on file
                              </span>
                            )}
                            {c.address ? (
                              <span className="mt-1 line-clamp-2 text-xs text-text-secondary">
                                {c.address}
                              </span>
                            ) : null}
                          </span>
                        </button>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="h-auto shrink-0 self-stretch rounded-xl border-border-soft text-text-secondary hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                          aria-label={`Remove ${c.name} from saved clients`}
                          onClick={() => setRemoveClientTarget(c)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ) : null}
          </section>

          <section className="overflow-hidden rounded-2xl border border-border-soft bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-soft px-5 py-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-teal">Line items</p>
              <Button type="button" variant="outline" size="sm" onClick={addLine}>
                <Plus className="h-4 w-4" /> Add line
              </Button>
            </div>
            <div className="bg-gradient-to-r from-cyan-300 via-teal-400 to-cyan-600 px-4 py-2.5 text-[11px] font-bold tracking-wide text-white sm:grid sm:grid-cols-[1.4fr_0.7fr_0.45fr_0.45fr_0.55fr_2.5rem] sm:gap-2">
              <span>DESCRIPTION</span>
              <span className="sm:text-right">RATE/ITEM</span>
              <span className="sm:text-right">CGST</span>
              <span className="sm:text-right">SGST</span>
              <span className="sm:text-right">TOTAL</span>
              <span className="hidden sm:block" aria-hidden />
            </div>
            <div className="divide-y divide-border-soft">
              {lines.length === 0 ? (
                <p className="px-5 py-6 text-center text-sm text-text-secondary">
                  No line items. Use <span className="font-medium text-navy">Add line</span> to add a row.
                </p>
              ) : null}
              {lines.map((line, index) => (
                <div
                  key={line.id}
                  className="grid gap-3 p-4 sm:grid-cols-[1.4fr_0.7fr_0.45fr_0.45fr_0.55fr_2.5rem] sm:items-end sm:gap-2"
                >
                  <div>
                    <Label className="sm:sr-only">Description line {index + 1}</Label>
                    <Input
                      value={line.description}
                      onChange={(e) => updateLine(line.id, { description: e.target.value })}
                      placeholder="Description"
                    />
                  </div>
                  <div>
                    <Label className="sm:sr-only">Rate line {index + 1}</Label>
                    <Input
                      value={line.amount}
                      onChange={(e) => updateLine(line.id, { amount: e.target.value })}
                      className="sm:text-right"
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <Label className="sm:sr-only">CGST % line {index + 1}</Label>
                    <Input
                      value={line.cgst}
                      onChange={(e) => updateLine(line.id, { cgst: e.target.value })}
                      className="sm:text-right"
                    />
                  </div>
                  <div>
                    <Label className="sm:sr-only">SGST % line {index + 1}</Label>
                    <Input
                      value={line.sgst}
                      onChange={(e) => updateLine(line.id, { sgst: e.target.value })}
                      className="sm:text-right"
                    />
                  </div>
                  <div className="rounded-lg bg-slate-50 px-2 py-2 text-right text-sm font-semibold text-navy sm:py-2.5">
                    {formatInrPreview(lineRowTotal(line))}
                  </div>
                  <div className="flex justify-end sm:justify-center">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-9 w-9 text-text-secondary hover:text-rose-600"
                      aria-label={`Remove line ${index + 1}`}
                      onClick={() => removeLine(line.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-soft bg-slate-50/80 px-5 py-4">
              <div className="text-sm text-text-secondary">
                <span className="font-semibold text-navy">Invoice total preview: </span>
                {formatInrPreview(invoiceTotalPreview)}
                <span className="ml-1 text-xs">({lines.length} line{lines.length === 1 ? '' : 's'})</span>
              </div>
              <Button type="button" disabled={createState.isLoading} onClick={() => void handleCreateInvoice()}>
                {createState.isLoading ? 'Creating…' : 'Create invoice'}
              </Button>
            </div>
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-4 lg:self-start">
          <section className="rounded-2xl border border-border-soft bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
              On PDF (fixed)
            </p>
            <p className="mt-2 text-lg font-bold text-navy">{INVOICE_SELLER_PREVIEW.companyName}</p>
            <dl className="mt-3 space-y-1.5 text-sm text-text-secondary">
              <div>
                <dt className="inline font-semibold text-navy">GSTIN: </dt>
                <dd className="inline">{INVOICE_SELLER_PREVIEW.gstin}</dd>
              </div>
              <div>
                <dt className="inline font-semibold text-navy">STATE: </dt>
                <dd className="inline">{INVOICE_SELLER_PREVIEW.state}</dd>
              </div>
              <div>
                <dt className="inline font-semibold text-navy">PAN: </dt>
                <dd className="inline">{INVOICE_SELLER_PREVIEW.pan}</dd>
              </div>
            </dl>
            <p className="mt-4 text-xs text-text-secondary">
              Bank details, signature, and footer are fixed on the corporate PDF.
            </p>
          </section>

          <section className="rounded-2xl border border-teal/20 bg-teal-soft/30 p-5">
            <p className="text-sm font-semibold text-teal">Tips</p>
            <ul className="mt-2 list-inside list-disc space-y-1 text-xs text-navy/80">
              <li>Add clients once; remove from the list with the trash icon (past invoices stay in history).</li>
              <li>Edit BILL TO any time before creating an invoice.</li>
              <li>Invoice number is assigned when you create the invoice.</li>
              <li>Use Add line for multiple rows on the corporate PDF table.</li>
              <li>Corporate PDF uses CGST/SGST columns from your percentages.</li>
            </ul>
          </section>
        </aside>
      </div>

      <InvoiceAddClientDialog
        open={addClientOpen}
        onOpenChange={setAddClientOpen}
        onCreated={handleClientCreated}
      />

      <Dialog
        open={removeClientTarget !== null}
        onOpenChange={(open) => {
          if (!updateClientState.isLoading && !open) setRemoveClientTarget(null)
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Remove saved client?</DialogTitle>
            <DialogDescription>
              {removeClientTarget ? (
                <>
                  <span className="font-medium text-navy">{removeClientTarget.name}</span> will be
                  removed from the saved list and dropdown. Existing invoices for this client remain
                  in invoice history.
                </>
              ) : null}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              disabled={updateClientState.isLoading}
              onClick={() => setRemoveClientTarget(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              disabled={updateClientState.isLoading}
              onClick={() => void handleConfirmRemoveClient()}
            >
              {updateClientState.isLoading ? 'Removing…' : 'Remove'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <ToastBanner message={toastMessage} tone={toastTone} />
    </div>
  )
}
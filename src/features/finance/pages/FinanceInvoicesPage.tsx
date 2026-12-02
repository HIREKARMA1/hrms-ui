/**
 * Create Corporate / Tax invoices (history lives on Invoice History page).
 */
import { useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'

import { Button } from '@/components/ui/button'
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
import { payrollBaseFromPathname } from '@/features/payroll/utils/payrollModuleBasePath'
import { payrollPathForTab } from '@/features/payroll/utils/payrollSectionRoutes'
import { getApiErrorMessage } from '@/services/api/errors'

import {
  useCreateInvoiceClientMutation,
  useCreateInvoiceMutation,
  useListInvoiceClientsQuery,
} from '../api/financeApi'

export function FinanceInvoicesPage() {
  const location = useLocation()
  const base = payrollBaseFromPathname(location.pathname)
  const clientsQuery = useListInvoiceClientsQuery({ activeOnly: true })
  const [createClient] = useCreateInvoiceClientMutation()
  const [createInvoice, createState] = useCreateInvoiceMutation()

  const [type, setType] = useState<'CORPORATE' | 'TAX'>('CORPORATE')
  const [clientId, setClientId] = useState('')
  const [invoiceDate, setInvoiceDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [description, setDescription] = useState('Resource deployment fee')
  const [amount, setAmount] = useState('50000')
  const [cgst, setCgst] = useState('9')
  const [sgst, setSgst] = useState('9')
  const [newClientName, setNewClientName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [ok, setOk] = useState<string | null>(null)

  const clients = clientsQuery.data?.items ?? []

  const previewTotal = useMemo(() => {
    const baseAmt = Number(amount) || 0
    const c = (baseAmt * (Number(cgst) || 0)) / 100
    const s = (baseAmt * (Number(sgst) || 0)) / 100
    return Math.round((baseAmt + c + s) * 100) / 100
  }, [amount, cgst, sgst])

  async function handleAddClient() {
    if (!newClientName.trim()) return
    setError(null)
    try {
      const client = await createClient({ name: newClientName.trim() }).unwrap()
      setClientId(client.id)
      setNewClientName('')
      setOk('Client created')
    } catch (e) {
      setError(getApiErrorMessage(e, 'Could not create client'))
    }
  }

  async function handleCreateInvoice() {
    setError(null)
    setOk(null)
    if (!clientId) {
      setError('Select or create a client')
      return
    }
    if (!invoiceDate) {
      setError('Select an invoice date')
      return
    }
    const baseAmt = Number(amount) || 0
    const cgstAmt = Math.round(((baseAmt * (Number(cgst) || 0)) / 100) * 100) / 100
    const sgstAmt = Math.round(((baseAmt * (Number(sgst) || 0)) / 100) * 100) / 100
    try {
      await createInvoice({
        type,
        invoiceDate,
        clientId,
        status: 'ISSUED',
        lines: [
          {
            description,
            amount: baseAmt,
            rate: baseAmt,
            quantity: 1,
            hsnSac: type === 'TAX' ? '998314' : null,
            adjustments: [
              { label: `CGST ${cgst}%`, amount: cgstAmt, percent: Number(cgst) || 0 },
              { label: `SGST ${sgst}%`, amount: sgstAmt, percent: Number(sgst) || 0 },
            ],
          },
        ],
      }).unwrap()
      setOk('Invoice created. Open Invoice History to view or download it.')
    } catch (e) {
      setError(getApiErrorMessage(e, 'Could not create invoice'))
    }
  }

  const clientsError = clientsQuery.isError
    ? getApiErrorMessage(clientsQuery.error, 'Could not load clients (check finance permissions).')
    : null

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-navy">Invoices</h2>
          <p className="mt-1 text-sm text-text-secondary">
            Create Corporate and Tax invoices. Browse past invoices from Invoice History.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link to={payrollPathForTab('Invoice History', base)}>Invoice history</Link>
        </Button>
      </div>

      {clientsError ? <p className="text-sm text-rose-600">{clientsError}</p> : null}
      {error ? <p className="text-sm text-rose-600">{error}</p> : null}
      {ok ? <p className="text-sm text-emerald-700">{ok}</p> : null}

      <section className="rounded-2xl border border-border-soft bg-white p-5 shadow-sm">
        <h3 className="text-sm font-semibold text-navy">Create invoice</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <Label>Type</Label>
            <Select value={type} onValueChange={(v) => setType(v as 'CORPORATE' | 'TAX')}>
              <SelectTrigger className="mt-1.5">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="CORPORATE">Corporate</SelectItem>
                <SelectItem value="TAX">Tax</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Date</Label>
            <div className="mt-1.5">
              <DatePicker value={invoiceDate} onChange={setInvoiceDate} placeholder="Invoice date" />
            </div>
          </div>
          <div>
            <Label>Client</Label>
            <Select value={clientId || undefined} onValueChange={setClientId}>
              <SelectTrigger className="mt-1.5">
                <SelectValue placeholder="Select client" />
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
          <div className="sm:col-span-2">
            <Label>Description</Label>
            <Input
              className="mt-1.5"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div>
            <Label>Amount</Label>
            <Input
              className="mt-1.5"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          <div>
            <Label>CGST %</Label>
            <Input className="mt-1.5" value={cgst} onChange={(e) => setCgst(e.target.value)} />
          </div>
          <div>
            <Label>SGST %</Label>
            <Input className="mt-1.5" value={sgst} onChange={(e) => setSgst(e.target.value)} />
          </div>
          <div>
            <Label>Total (preview)</Label>
            <p className="mt-2 text-sm font-semibold text-navy">
              {previewTotal.toLocaleString('en-IN')}
            </p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            type="button"
            disabled={createState.isLoading}
            onClick={() => void handleCreateInvoice()}
          >
            {createState.isLoading ? 'Saving…' : 'Create invoice'}
          </Button>
        </div>
        <div className="mt-4 flex flex-wrap items-end gap-2 border-t border-border-soft pt-4">
          <div className="min-w-[220px] flex-1">
            <Label>New client name</Label>
            <Input
              className="mt-1.5"
              value={newClientName}
              onChange={(e) => setNewClientName(e.target.value)}
              placeholder="Bill-to company"
            />
          </div>
          <Button type="button" variant="outline" onClick={() => void handleAddClient()}>
            Add client
          </Button>
        </div>
      </section>
    </div>
  )
}

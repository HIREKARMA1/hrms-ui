import { useEffect, useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getApiErrorMessage } from '@/services/api/errors'

import { useUpdateInvoiceClientMutation, type InvoiceClient } from '../api/financeApi'
import { INVOICE_SELLER_PREVIEW } from '../constants/invoiceSellerPreview'

type BillToDraft = {
  name: string
  address: string
  gstin: string
  placeOfSupply: string
}

function draftFromClient(client: InvoiceClient): BillToDraft {
  return {
    name: client.name,
    address: client.address?.trim() ?? '',
    gstin: client.gstin?.trim() ?? '',
    placeOfSupply: client.placeOfSupply?.trim() ?? '',
  }
}

function draftsEqual(a: BillToDraft, b: BillToDraft) {
  return (
    a.name === b.name &&
    a.address === b.address &&
    a.gstin === b.gstin &&
    a.placeOfSupply === b.placeOfSupply
  )
}

type InvoiceBillToEditorProps = {
  client: InvoiceClient
  onSaved?: (client: InvoiceClient) => void
}

export function InvoiceBillToEditor({ client, onSaved }: InvoiceBillToEditorProps) {
  const [updateClient, updateState] = useUpdateInvoiceClientMutation()
  const [error, setError] = useState<string | null>(null)
  const savedDraft = useMemo(() => draftFromClient(client), [client])
  const [draft, setDraft] = useState<BillToDraft>(savedDraft)

  useEffect(() => {
    setDraft(savedDraft)
    setError(null)
  }, [savedDraft])

  const isDirty = !draftsEqual(draft, savedDraft)

  async function handleSave() {
    if (!draft.name.trim()) {
      setError('Client name is required')
      return
    }
    setError(null)
    try {
      const updated = await updateClient({
        id: client.id,
        body: {
          name: draft.name.trim(),
          address: draft.address.trim() || null,
          gstin: draft.gstin.trim() || null,
          placeOfSupply: draft.placeOfSupply.trim() || null,
        },
      }).unwrap()
      onSaved?.(updated)
    } catch (e) {
      setError(getApiErrorMessage(e, 'Could not save bill-to details'))
    }
  }

  function handleReset() {
    setDraft(savedDraft)
    setError(null)
  }

  const fields: Array<{
    key: keyof BillToDraft
    label: string
    placeholder: string
    id: string
  }> = [
    { key: 'name', label: 'NAME', placeholder: 'Bill-to company', id: 'bill-to-name' },
    { key: 'address', label: 'ADDRESS', placeholder: 'Full billing address', id: 'bill-to-address' },
    { key: 'gstin', label: 'GSTIN', placeholder: 'e.g. 29AABCZ2567P1ZH', id: 'bill-to-gstin' },
    {
      key: 'placeOfSupply',
      label: 'Place',
      placeholder: INVOICE_SELLER_PREVIEW.placeDefault,
      id: 'bill-to-place',
    },
  ]

  return (
    <div className="mt-4 rounded-xl border border-teal/25 bg-gradient-to-b from-teal-soft/40 to-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-bold text-navy">BILL TO</p>
        {isDirty ? (
          <span className="text-xs font-medium text-amber-700">Unsaved changes</span>
        ) : null}
      </div>
      <p className="mt-1 text-xs text-text-secondary">
        Edits are saved to this client and used on the invoice PDF.
      </p>

      {error ? (
        <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      <div className="mt-4 space-y-3">
        {fields.map(({ key, label, placeholder, id }) => (
          <div key={key}>
            <Label htmlFor={id} className="text-xs font-bold uppercase tracking-wide text-navy">
              {label}
            </Label>
            <Input
              id={id}
              className="mt-1.5 bg-white"
              value={draft[key]}
              onChange={(e) => setDraft((prev) => ({ ...prev, [key]: e.target.value }))}
              placeholder={placeholder}
            />
          </div>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          disabled={!isDirty || updateState.isLoading}
          onClick={() => void handleSave()}
        >
          {updateState.isLoading ? 'Saving…' : 'Save bill-to details'}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={!isDirty || updateState.isLoading}
          onClick={handleReset}
        >
          Reset
        </Button>
      </div>
    </div>
  )
}
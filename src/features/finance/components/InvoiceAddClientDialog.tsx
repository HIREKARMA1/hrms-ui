import { useState } from 'react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getApiErrorMessage } from '@/services/api/errors'

import { useCreateInvoiceClientMutation, type InvoiceClient } from '../api/financeApi'

type InvoiceAddClientDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreated: (client: InvoiceClient) => void
}

export function InvoiceAddClientDialog({
  open,
  onOpenChange,
  onCreated,
}: InvoiceAddClientDialogProps) {
  const [createClient, createState] = useCreateInvoiceClientMutation()
  const [name, setName] = useState('')
  const [address, setAddress] = useState('')
  const [gstin, setGstin] = useState('')
  const [placeOfSupply, setPlaceOfSupply] = useState('')
  const [error, setError] = useState<string | null>(null)

  function resetForm() {
    setName('')
    setAddress('')
    setGstin('')
    setPlaceOfSupply('')
    setError(null)
  }

  async function handleSubmit() {
    if (!name.trim()) {
      setError('Client name is required')
      return
    }
    setError(null)
    try {
      const client = await createClient({
        name: name.trim(),
        address: address.trim() || null,
        gstin: gstin.trim() || null,
        placeOfSupply: placeOfSupply.trim() || null,
      }).unwrap()
      onCreated(client)
      resetForm()
      onOpenChange(false)
    } catch (e) {
      setError(getApiErrorMessage(e, 'Could not create client'))
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!createState.isLoading) {
          onOpenChange(next)
          if (!next) resetForm()
        }
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add bill-to client</DialogTitle>
          <DialogDescription>
            These details appear under BILL TO on the corporate invoice PDF (NAME, ADDRESS, GSTIN,
            Place).
          </DialogDescription>
        </DialogHeader>

        {error ? (
          <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        ) : null}

        <div className="grid gap-3">
          <div>
            <Label htmlFor="inv-client-name">Client name</Label>
            <Input
              id="inv-client-name"
              className="mt-1.5"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Bill-to company"
            />
          </div>
          <div>
            <Label htmlFor="inv-client-address">Address</Label>
            <Input
              id="inv-client-address"
              className="mt-1.5"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Full billing address"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="inv-client-gstin">GSTIN</Label>
              <Input
                id="inv-client-gstin"
                className="mt-1.5"
                value={gstin}
                onChange={(e) => setGstin(e.target.value)}
                placeholder="e.g. 29AABCZ2567P1ZH"
              />
            </div>
            <div>
              <Label htmlFor="inv-client-place">Place of supply</Label>
              <Input
                id="inv-client-place"
                className="mt-1.5"
                value={placeOfSupply}
                onChange={(e) => setPlaceOfSupply(e.target.value)}
                placeholder="City, state, country"
              />
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            type="button"
            variant="outline"
            disabled={createState.isLoading}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button type="button" disabled={createState.isLoading} onClick={() => void handleSubmit()}>
            {createState.isLoading ? 'Saving…' : 'Add client'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
/**
 * Invoice history: searchable paginated table with PDF view / download actions.
 */
import { useEffect, useMemo, useState } from 'react'
import { MoreVertical, Search } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { TablePagination } from '@/components/ui/table-pagination'
import { downloadBlob, openBlobInNewTab } from '@/features/payroll/utils/downloadBlob'
import { payrollBaseFromPathname } from '@/features/payroll/utils/payrollModuleBasePath'
import { payrollPathForTab } from '@/features/payroll/utils/payrollSectionRoutes'
import { getApiErrorMessage } from '@/services/api/errors'

import { useDownloadInvoicePdfMutation, useListInvoicesQuery } from '../api/financeApi'

const PAGE_SIZE = 10

export function FinanceInvoiceHistoryPage() {
  const location = useLocation()
  const base = payrollBaseFromPathname(location.pathname)
  const [searchInput, setSearchInput] = useState('')
  const [searchQ, setSearchQ] = useState('')
  const [page, setPage] = useState(1)
  const [error, setError] = useState<string | null>(null)

  const invoicesQuery = useListInvoicesQuery({
    page,
    limit: PAGE_SIZE,
    q: searchQ || undefined,
  })
  const [downloadPdf] = useDownloadInvoicePdfMutation()
  const [pdfActionId, setPdfActionId] = useState<string | null>(null)

  const invoices = invoicesQuery.data?.items ?? []
  const pagination = invoicesQuery.data?.pagination
  const totalPages = pagination?.totalPages ?? 1
  const total = pagination?.total ?? 0

  useEffect(() => {
    setPage(1)
  }, [searchQ])

  function handleSearch(event: React.FormEvent) {
    event.preventDefault()
    setSearchQ(searchInput.trim())
  }

  async function fetchInvoicePdf(id: string) {
    setPdfActionId(id)
    setError(null)
    try {
      return await downloadPdf(id).unwrap()
    } finally {
      setPdfActionId(null)
    }
  }

  async function handleDownload(id: string) {
    try {
      const file = await fetchInvoicePdf(id)
      downloadBlob(file.blob, file.fileName)
    } catch (e) {
      setError(getApiErrorMessage(e, 'Could not download invoice PDF'))
    }
  }

  async function handleViewPdf(id: string) {
    try {
      const file = await fetchInvoicePdf(id)
      const opened = openBlobInNewTab(file.blob)
      if (!opened) {
        setError('Pop-up blocked. Allow pop-ups for this site or use Download PDF.')
      }
    } catch (e) {
      setError(getApiErrorMessage(e, 'Could not open invoice PDF'))
    }
  }

  const loadError = invoicesQuery.isError
    ? getApiErrorMessage(invoicesQuery.error, 'Could not load invoices')
    : null

  const rows = useMemo(() => invoices, [invoices])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-navy">Invoice history</h2>
          <p className="mt-1 text-sm text-text-secondary">
            Search and browse issued invoices. Create new invoices from the Invoices page.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link to={payrollPathForTab('Invoices', base)}>Create invoice</Link>
        </Button>
      </div>

      <form
        onSubmit={handleSearch}
        className="flex flex-wrap items-end gap-2 rounded-2xl border border-border-soft bg-white p-4 shadow-sm"
      >
        <div className="min-w-[220px] flex-1">
          <label htmlFor="invoice-search" className="text-xs font-medium text-text-secondary">
            Search
          </label>
          <div className="relative mt-1.5">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-text-secondary" />
            <Input
              id="invoice-search"
              className="pl-9"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Invoice number, client, or reference"
            />
          </div>
        </div>
        <Button type="submit">Search</Button>
        {searchQ ? (
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setSearchInput('')
              setSearchQ('')
            }}
          >
            Clear
          </Button>
        ) : null}
      </form>

      {loadError ? <p className="text-sm text-rose-600">{loadError}</p> : null}
      {error ? <p className="text-sm text-rose-600">{error}</p> : null}

      <div className="rounded-2xl border border-border-soft bg-white shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12">#</TableHead>
              <TableHead>Number</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Client</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Total</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-[72px]">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {invoicesQuery.isLoading ? (
              <TableRow>
                <TableCell colSpan={8} className="py-8 text-center text-text-secondary">
                  Loading invoices…
                </TableCell>
              </TableRow>
            ) : rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="py-8 text-center text-text-secondary">
                  {searchQ ? 'No invoices match your search.' : 'No invoices yet.'}
                </TableCell>
              </TableRow>
            ) : (
              rows.map((inv, index) => (
                <TableRow key={inv.id}>
                  <TableCell className="text-xs text-text-secondary">
                    {(page - 1) * PAGE_SIZE + index + 1}
                  </TableCell>
                  <TableCell className="font-mono text-xs">{inv.invoiceNumber}</TableCell>
                  <TableCell>{inv.type}</TableCell>
                  <TableCell>{inv.client?.name ?? '—'}</TableCell>
                  <TableCell>{String(inv.invoiceDate).slice(0, 10)}</TableCell>
                  <TableCell className="font-medium">
                    {Number(inv.grandTotal).toLocaleString('en-IN')}
                  </TableCell>
                  <TableCell>{inv.status}</TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          type="button"
                          size="icon"
                          variant="outline"
                          className="h-8 w-8"
                          aria-label={`Actions for ${inv.invoiceNumber}`}
                        >
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-44">
                        <DropdownMenuItem
                          disabled={pdfActionId === inv.id}
                          onClick={() => void handleViewPdf(inv.id)}
                        >
                          View PDF
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          disabled={pdfActionId === inv.id}
                          onClick={() => void handleDownload(inv.id)}
                        >
                          Download PDF
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        <div className="border-t border-border-soft px-3 py-3">
          <TablePagination
            page={page}
            totalPages={totalPages}
            total={total}
            itemLabel="invoices"
            onPageChange={setPage}
            disabled={invoicesQuery.isLoading}
          />
        </div>
      </div>
    </div>
  )
}

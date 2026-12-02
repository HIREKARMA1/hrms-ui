/**
 * Invoice history: searchable paginated table with view / PDF download actions.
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
import { downloadBlob } from '@/features/payroll/utils/downloadBlob'
import { payrollBaseFromPathname } from '@/features/payroll/utils/payrollModuleBasePath'
import { payrollPathForTab } from '@/features/payroll/utils/payrollSectionRoutes'
import { getApiErrorMessage } from '@/services/api/errors'

import {
  useDownloadInvoicePdfMutation,
  useGetInvoiceQuery,
  useListInvoicesQuery,
  type Invoice,
} from '../api/financeApi'

const PAGE_SIZE = 10

export function FinanceInvoiceHistoryPage() {
  const location = useLocation()
  const base = payrollBaseFromPathname(location.pathname)
  const [searchInput, setSearchInput] = useState('')
  const [searchQ, setSearchQ] = useState('')
  const [page, setPage] = useState(1)
  const [detailId, setDetailId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const invoicesQuery = useListInvoicesQuery({
    page,
    limit: PAGE_SIZE,
    q: searchQ || undefined,
  })
  const [downloadPdf, downloadState] = useDownloadInvoicePdfMutation()
  const detailQuery = useGetInvoiceQuery(detailId ?? '', { skip: !detailId })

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

  async function handleDownload(id: string) {
    setError(null)
    try {
      const file = await downloadPdf(id).unwrap()
      downloadBlob(file.blob, file.fileName)
    } catch (e) {
      setError(getApiErrorMessage(e, 'Could not download invoice PDF'))
    }
  }

  const loadError = invoicesQuery.isError
    ? getApiErrorMessage(invoicesQuery.error, 'Could not load invoices')
    : null

  const detail = detailQuery.data as Invoice | undefined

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
                <TableCell colSpan={7} className="py-8 text-center text-text-secondary">
                  Loading invoices…
                </TableCell>
              </TableRow>
            ) : rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="py-8 text-center text-text-secondary">
                  {searchQ ? 'No invoices match your search.' : 'No invoices yet.'}
                </TableCell>
              </TableRow>
            ) : (
              rows.map((inv) => (
                <TableRow key={inv.id}>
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
                      <DropdownMenuContent align="end" className="w-40">
                        <DropdownMenuItem onSelect={() => setDetailId(inv.id)}>
                          View
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          disabled={downloadState.isLoading}
                          onSelect={() => void handleDownload(inv.id)}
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

      {detailId ? (
        <section className="rounded-2xl border border-border-soft bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-navy">Invoice detail</h3>
              {detailQuery.isLoading ? (
                <p className="mt-2 text-sm text-text-secondary">Loading…</p>
              ) : detail ? (
                <div className="mt-2 space-y-1 text-sm text-text-secondary">
                  <p>
                    <span className="font-medium text-navy">{detail.invoiceNumber}</span>
                    {' · '}
                    {detail.type} · {detail.status}
                  </p>
                  <p>Client: {detail.client?.name}</p>
                  <p>Date: {String(detail.invoiceDate).slice(0, 10)}</p>
                  <p>Subtotal: {Number(detail.subtotal).toLocaleString('en-IN')}</p>
                  <p>Tax: {Number(detail.taxTotal).toLocaleString('en-IN')}</p>
                  <p className="font-semibold text-navy">
                    Total: {Number(detail.grandTotal).toLocaleString('en-IN')}
                  </p>
                  <ul className="mt-2 list-disc pl-5">
                    {detail.lines.map((line) => (
                      <li key={line.id}>
                        {line.description} — {Number(line.amount).toLocaleString('en-IN')}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <p className="mt-2 text-sm text-rose-600">Could not load invoice.</p>
              )}
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={downloadState.isLoading}
                onClick={() => void handleDownload(detailId)}
              >
                Download PDF
              </Button>
              <Button type="button" variant="ghost" onClick={() => setDetailId(null)}>
                Close
              </Button>
            </div>
          </div>
        </section>
      ) : null}
    </div>
  )
}

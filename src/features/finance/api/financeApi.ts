/**
 * RTK Query: invoice clients and corporate/tax invoices.
 */
import type { RootState } from '@/app/store'
import { env } from '@/config/env'
import { baseApi } from '@/services/api/baseApi'
import { unwrapData, type ApiResponse } from '@/services/api/types'

const CLIENTS_TAG = { type: 'Finance' as const, id: 'CLIENTS' }
const INVOICES_TAG = { type: 'Finance' as const, id: 'INVOICES' }

export type InvoiceClient = {
  id: string
  name: string
  address: string | null
  gstin: string | null
  state: string | null
  stateCode: string | null
  pan: string | null
  placeOfSupply: string | null
  email: string | null
  phone: string | null
  isActive: boolean
}

export type Invoice = {
  id: string
  type: 'CORPORATE' | 'TAX' | 'EXCEL_SHEET' | 'LETTER'
  invoiceNumber: string
  invoiceDate: string
  referenceNo: string | null
  otherReferences: string | null
  placeOfSupply: string | null
  sellerSnapshot: Record<string, string>
  subtotal: string | number
  taxTotal: string | number
  grandTotal: string | number
  amountInWords: string | null
  status: 'DRAFT' | 'ISSUED' | 'CANCELLED'
  client: InvoiceClient
  lines: Array<{
    id: string
    description: string
    hsnSac: string | null
    quantity: string | number | null
    rate: string | number | null
    amount: string | number
    adjustments: Array<{ label: string; amount: number; percent?: number | null }> | null
  }>
}

export const financeApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listInvoiceClients: build.query<{ items: InvoiceClient[] }, { activeOnly?: boolean } | void>({
      query: (arg) => ({
        url: '/finance/clients',
        params: arg?.activeOnly ? { activeOnly: true } : undefined,
      }),
      transformResponse: (response: ApiResponse<{ items: InvoiceClient[] }>) =>
        unwrapData(response),
      providesTags: [CLIENTS_TAG],
    }),
    createInvoiceClient: build.mutation<InvoiceClient, Partial<InvoiceClient> & { name: string }>({
      query: (body) => ({ url: '/finance/clients', method: 'POST', body }),
      transformResponse: (response: ApiResponse<InvoiceClient>) => unwrapData(response),
      invalidatesTags: [CLIENTS_TAG],
    }),
    listInvoices: build.query<
      {
        items: Invoice[]
        pagination: { page: number; limit: number; total: number; totalPages: number }
      },
      {
        type?: string
        clientId?: string
        status?: string
        q?: string
        page?: number
        limit?: number
      } | void
    >({
      query: (arg) => ({ url: '/finance/invoices', params: arg ?? undefined }),
      transformResponse: (
        response: ApiResponse<{
          items: Invoice[]
          pagination: { page: number; limit: number; total: number; totalPages: number }
        }>,
      ) => unwrapData(response),
      providesTags: [INVOICES_TAG],
    }),
    getInvoice: build.query<Invoice, string>({
      query: (id) => `/finance/invoices/${encodeURIComponent(id)}`,
      transformResponse: (response: ApiResponse<Invoice>) => unwrapData(response),
      providesTags: (_r, _e, id) => [{ type: 'Finance', id }],
    }),
    createInvoice: build.mutation<Invoice, Record<string, unknown>>({
      query: (body) => ({ url: '/finance/invoices', method: 'POST', body }),
      transformResponse: (response: ApiResponse<Invoice>) => unwrapData(response),
      invalidatesTags: [INVOICES_TAG],
    }),
    downloadInvoicePdf: build.mutation<{ blob: Blob; fileName: string }, string>({
      queryFn: async (id, { getState }) => {
        const token = (getState() as RootState).auth.accessToken
        if (!token) return { error: { status: 401, data: 'Not signed in' } }
        try {
          const response = await fetch(
            `${env.apiBaseUrl}/finance/invoices/${encodeURIComponent(id)}/pdf`,
            { headers: { Authorization: `Bearer ${token}` } },
          )
          if (!response.ok) {
            return { error: { status: response.status, data: await response.text() } }
          }
          const blob = await response.blob()
          const disposition = response.headers.get('Content-Disposition') ?? ''
          const match = /filename="?([^"]+)"?/i.exec(disposition)
          return {
            data: {
              blob,
              fileName: match?.[1] ?? `invoice-${id}.pdf`,
            },
          }
        } catch (cause) {
          return { error: { status: 'FETCH_ERROR', error: String(cause) } }
        }
      },
    }),
  }),
})

export const {
  useListInvoiceClientsQuery,
  useCreateInvoiceClientMutation,
  useListInvoicesQuery,
  useGetInvoiceQuery,
  useCreateInvoiceMutation,
  useDownloadInvoicePdfMutation,
} = financeApi

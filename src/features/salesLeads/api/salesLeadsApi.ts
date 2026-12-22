/**
 * RTK Query client for Sales Lead Management (`/sales-leads`).
 * Access is scoped on the server: admins see everything, managers their
 * department, employees only their assigned leads.
 */
import type { FetchArgs } from '@reduxjs/toolkit/query'

import { baseApi } from '@/services/api/baseApi'
import { unwrapData, type ApiResponse } from '@/services/api/types'

import type {
  AssignResult,
  ClaimSalesLeadsResult,
  DashboardArgs,
  ListSalesLeadsArgs,
  LogInteractionBody,
  SalesLeadAssignee,
  SalesLeadDashboard,
  SalesLeadDetail,
  SalesLeadDuplicate,
  SalesLeadEmployeeActivity,
  SalesLeadInput,
  SalesLeadMeta,
  SalesLeadsPage,
  UploadBatch,
  UploadBatchDetail,
  UploadCommitResult,
  UploadPreview,
} from './salesLeadsApi.types'

export const SALES_LEADS_PAGE_SIZE = 25

const LIST_TAG = { type: 'SalesLead' as const, id: 'LIST' }
const DASHBOARD_TAG = { type: 'SalesLead' as const, id: 'DASHBOARD' }
const ASSIGNEES_TAG = { type: 'SalesLead' as const, id: 'ASSIGNEES' }
const BATCHES_TAG = { type: 'SalesLead' as const, id: 'BATCHES' }

function listParams(args: ListSalesLeadsArgs) {
  const params: Record<string, string | number> = {}
  for (const [key, value] of Object.entries(args)) {
    if (value === undefined || value === null || value === '' || value === false) continue
    params[key] = typeof value === 'boolean' ? 'true' : (value as string | number)
  }
  return params
}

function uploadForm(file: File, departmentId?: string) {
  const form = new FormData()
  form.append('file', file, file.name)
  if (departmentId) form.append('departmentId', departmentId)
  return form
}

function invalidateLead(id: string) {
  return [
    { type: 'SalesLead' as const, id },
    LIST_TAG,
    DASHBOARD_TAG,
    ASSIGNEES_TAG,
  ]
}

export const salesLeadsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getSalesLeadMeta: build.query<SalesLeadMeta, void>({
      query: () => '/sales-leads/meta',
      transformResponse: (response: ApiResponse<SalesLeadMeta>) => unwrapData(response),
    }),

    listSalesLeads: build.query<SalesLeadsPage, ListSalesLeadsArgs>({
      query: (args) => ({ url: '/sales-leads', params: listParams(args) }),
      transformResponse: (response: ApiResponse<SalesLeadsPage>) => unwrapData(response),
      providesTags: (page) => [
        LIST_TAG,
        ...(page?.items ?? []).map((item) => ({ type: 'SalesLead' as const, id: item.id })),
      ],
    }),

    listMySalesLeads: build.query<SalesLeadsPage, ListSalesLeadsArgs>({
      query: (args) => ({ url: '/sales-leads/my', params: listParams(args) }),
      transformResponse: (response: ApiResponse<SalesLeadsPage>) => unwrapData(response),
      providesTags: (page) => [
        LIST_TAG,
        ...(page?.items ?? []).map((item) => ({ type: 'SalesLead' as const, id: item.id })),
      ],
    }),

    getSalesLead: build.query<SalesLeadDetail, string>({
      query: (id) => `/sales-leads/${encodeURIComponent(id)}`,
      transformResponse: (response: ApiResponse<SalesLeadDetail>) => unwrapData(response),
      providesTags: (_result, _error, id) => [{ type: 'SalesLead', id }],
    }),

    listSalesLeadIds: build.mutation<
      { ids: string[]; total: number; truncated: boolean },
      ListSalesLeadsArgs
    >({
      query: (args) => ({ url: '/sales-leads/ids', params: listParams(args) }),
      transformResponse: (
        response: ApiResponse<{ ids: string[]; total: number; truncated: boolean }>,
      ) => unwrapData(response),
    }),

    getSalesLeadAssignees: build.query<SalesLeadAssignee[], { departmentId?: string } | void>({
      query: (args) => ({
        url: '/sales-leads/assignees',
        params: args?.departmentId ? { departmentId: args.departmentId } : undefined,
      }),
      transformResponse: (response: ApiResponse<{ items: SalesLeadAssignee[] }>) =>
        unwrapData(response).items,
      providesTags: [ASSIGNEES_TAG],
    }),

    getSalesLeadDashboard: build.query<SalesLeadDashboard, DashboardArgs>({
      query: (args) => ({ url: '/sales-leads/dashboard', params: listParams(args) }),
      transformResponse: (response: ApiResponse<SalesLeadDashboard>) => unwrapData(response),
      providesTags: [DASHBOARD_TAG],
    }),

    getSalesLeadEmployeeActivity: build.query<
      SalesLeadEmployeeActivity,
      { employeeId: string; from: string; to: string }
    >({
      query: (params) => ({ url: '/sales-leads/employee-activity', params }),
      transformResponse: (response: ApiResponse<SalesLeadEmployeeActivity>) => unwrapData(response),
      providesTags: [LIST_TAG, DASHBOARD_TAG],
    }),

    createSalesLead: build.mutation<SalesLeadDetail, SalesLeadInput>({
      query: (body) => ({ url: '/sales-leads', method: 'POST', body }),
      transformResponse: (response: ApiResponse<SalesLeadDetail>) => unwrapData(response),
      invalidatesTags: [LIST_TAG, DASHBOARD_TAG, ASSIGNEES_TAG],
    }),

    updateSalesLead: build.mutation<SalesLeadDetail, { id: string; body: Partial<SalesLeadInput> }>({
      query: ({ id, body }) => ({
        url: `/sales-leads/${encodeURIComponent(id)}`,
        method: 'PATCH',
        body,
      }),
      transformResponse: (response: ApiResponse<SalesLeadDetail>) => unwrapData(response),
      invalidatesTags: (_result, _error, { id }) => invalidateLead(id),
    }),

    deleteSalesLead: build.mutation<{ id: string }, string>({
      query: (id) => ({ url: `/sales-leads/${encodeURIComponent(id)}`, method: 'DELETE' }),
      transformResponse: (response: ApiResponse<{ id: string }>) => unwrapData(response),
      invalidatesTags: (_result, _error, id) => invalidateLead(id),
    }),

    checkSalesLeadDuplicates: build.mutation<
      SalesLeadDuplicate[],
      { email?: string; phone?: string; excludeId?: string }
    >({
      query: (body) => ({ url: '/sales-leads/duplicate-check', method: 'POST', body }),
      transformResponse: (response: ApiResponse<{ duplicates: SalesLeadDuplicate[] }>) =>
        unwrapData(response).duplicates,
    }),

    logSalesLeadInteraction: build.mutation<
      SalesLeadDetail,
      { id: string; body: LogInteractionBody }
    >({
      query: ({ id, body }) => ({
        url: `/sales-leads/${encodeURIComponent(id)}/interactions`,
        method: 'POST',
        body,
      }),
      transformResponse: (response: ApiResponse<SalesLeadDetail>) => unwrapData(response),
      invalidatesTags: (_result, _error, { id }) => invalidateLead(id),
    }),

    assignSalesLeads: build.mutation<
      AssignResult & { message?: string },
      { leadIds: string[]; employeeId: string | null; note?: string }
    >({
      query: (body) => ({ url: '/sales-leads/assign', method: 'POST', body }),
      transformResponse: (response: ApiResponse<AssignResult>) => ({
        ...unwrapData(response),
        message: response.message,
      }),
      invalidatesTags: (_result, _error, { leadIds }) => [
        LIST_TAG,
        DASHBOARD_TAG,
        ASSIGNEES_TAG,
        ...leadIds.map((id) => ({ type: 'SalesLead' as const, id })),
      ],
    }),

    getSalesLeadClaimPool: build.query<{ available: number }, void>({
      query: () => '/sales-leads/claim',
      transformResponse: (response: ApiResponse<{ available: number }>) => unwrapData(response),
      // Any lead change can grow or shrink the unassigned pool.
      providesTags: [LIST_TAG],
    }),

    claimSalesLeads: build.mutation<ClaimSalesLeadsResult, { count: number }>({
      query: (body) => ({ url: '/sales-leads/claim', method: 'POST', body }),
      transformResponse: (response: ApiResponse<ClaimSalesLeadsResult>) => ({
        ...unwrapData(response),
        message: response.message,
      }),
      invalidatesTags: [LIST_TAG, DASHBOARD_TAG, ASSIGNEES_TAG],
    }),

    distributeSalesLeads: build.mutation<
      AssignResult & { message?: string },
      {
        leadIds: string[]
        employeeIds?: string[]
        allocations?: Array<{ employeeId: string; count: number }>
        note?: string
      }
    >({
      query: (body) => ({ url: '/sales-leads/assign/distribute', method: 'POST', body }),
      transformResponse: (response: ApiResponse<AssignResult>) => ({
        ...unwrapData(response),
        message: response.message,
      }),
      invalidatesTags: (_result, _error, { leadIds }) => [
        LIST_TAG,
        DASHBOARD_TAG,
        ASSIGNEES_TAG,
        ...leadIds.map((id) => ({ type: 'SalesLead' as const, id })),
      ],
    }),

    previewSalesLeadUpload: build.mutation<UploadPreview, { file: File }>({
      query: ({ file }) => ({
        url: '/sales-leads/upload/preview',
        method: 'POST',
        body: uploadForm(file),
      }),
      transformResponse: (response: ApiResponse<UploadPreview>) => unwrapData(response),
    }),

    commitSalesLeadUpload: build.mutation<
      UploadCommitResult,
      { file: File; departmentId?: string }
    >({
      query: ({ file, departmentId }) => ({
        url: '/sales-leads/upload/commit',
        method: 'POST',
        body: uploadForm(file, departmentId),
      }),
      transformResponse: (response: ApiResponse<UploadCommitResult>) => unwrapData(response),
      invalidatesTags: [LIST_TAG, DASHBOARD_TAG, BATCHES_TAG],
    }),

    listSalesLeadUploads: build.query<UploadBatch[], void>({
      query: () => '/sales-leads/upload/batches',
      transformResponse: (response: ApiResponse<{ items: UploadBatch[] }>) =>
        unwrapData(response).items,
      providesTags: [BATCHES_TAG],
    }),

    getSalesLeadUpload: build.query<UploadBatchDetail, string>({
      query: (id) => `/sales-leads/upload/batches/${encodeURIComponent(id)}`,
      transformResponse: (response: ApiResponse<UploadBatchDetail>) => unwrapData(response),
    }),

    downloadSalesLeadTemplate: build.mutation<Blob, void>({
      query: (): FetchArgs => ({
        url: '/sales-leads/upload/template',
        responseHandler: (response) => response.blob(),
        cache: 'no-cache',
      }),
    }),

    exportSalesLeads: build.mutation<Blob, ListSalesLeadsArgs>({
      query: (args): FetchArgs => ({
        url: '/sales-leads/export',
        params: listParams({ ...args, page: undefined, limit: undefined }),
        responseHandler: (response) => response.blob(),
        cache: 'no-cache',
      }),
    }),
  }),
})

export const {
  useGetSalesLeadMetaQuery,
  useListSalesLeadsQuery,
  useListMySalesLeadsQuery,
  useGetSalesLeadQuery,
  useListSalesLeadIdsMutation,
  useGetSalesLeadAssigneesQuery,
  useGetSalesLeadDashboardQuery,
  useGetSalesLeadEmployeeActivityQuery,
  useCreateSalesLeadMutation,
  useUpdateSalesLeadMutation,
  useDeleteSalesLeadMutation,
  useCheckSalesLeadDuplicatesMutation,
  useLogSalesLeadInteractionMutation,
  useAssignSalesLeadsMutation,
  useGetSalesLeadClaimPoolQuery,
  useClaimSalesLeadsMutation,
  useDistributeSalesLeadsMutation,
  usePreviewSalesLeadUploadMutation,
  useCommitSalesLeadUploadMutation,
  useListSalesLeadUploadsQuery,
  useGetSalesLeadUploadQuery,
  useLazyGetSalesLeadUploadQuery,
  useDownloadSalesLeadTemplateMutation,
  useExportSalesLeadsMutation,
} = salesLeadsApi

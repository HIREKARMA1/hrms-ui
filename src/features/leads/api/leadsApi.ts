/**
 * RTK Query client for Leads Management (`/leads`).
 * Sources/categories live in `leadSourcesApi` / `leadCategoriesApi`.
 */
import type { FetchArgs } from '@reduxjs/toolkit/query'

import { baseApi } from '@/services/api/baseApi'
import { getApiErrorMessage } from '@/services/api/errors'
import { unwrapData, type ApiResponse } from '@/services/api/types'

import type {
  AddLeadNoteBody,
  AssignLeadBody,
  BackendLead,
  BackendLeadPriority,
  BackendLeadStatus,
  BulkAssignLeadsBody,
  BulkAssignLeadsResult,
  BulkCallStatusBody,
  BulkCallStatusResult,
  BulkUploadResult,
  ClaimLeadsBody,
  ClaimLeadsResult,
  CreateLeadBody,
  DuplicateCheckBody,
  DuplicateCheckResult,
  ImportSheetsBody,
  ImportSheetsResult,
  LeadActivityArgs,
  LeadActivityResult,
  LeadsAdminOverviewResult,
  MyLeadOverviewArgs,
  MyLeadOverviewResult,
  LeadAnalyticsArgs,
  LeadAnalyticsResult,
  LeadEmployeeAnalyticsArgs,
  LeadEmployeeAnalyticsResult,
  LeadJd,
  LeadJdDraft,
  LeadsPage,
  ListLeadsArgs,
  SheetSyncLogsPage,
  UpdateLeadBody,
  UpdateLeadPriorityBody,
  UpdateLeadStatusBody,
} from './leadsApi.types'

export const LEADS_PAGE_SIZE = 20
export const LEADS_MAX_LIMIT = 100

const LIST_TAG = { type: 'Lead' as const, id: 'LIST' }
const ANALYTICS_TAG = { type: 'Lead' as const, id: 'ANALYTICS' }
const SHEET_SYNC_TAG = { type: 'LeadSheetSync' as const, id: 'LIST' }

const STATUSES = new Set<BackendLeadStatus>([
  'NEW',
  'CONTACTED',
  'QUALIFIED',
  'PROPOSAL',
  'NEGOTIATION',
  'WON',
  'LOST',
])

const PRIORITIES = new Set<BackendLeadPriority>(['LOW', 'MEDIUM', 'HIGH'])

function clampLimit(limit: number | undefined) {
  return Math.min(Math.max(Math.trunc(limit ?? LEADS_PAGE_SIZE), 1), LEADS_MAX_LIMIT)
}

function clampPage(page: number | undefined) {
  return Math.max(Math.trunc(page ?? 1), 1)
}

function listParams(args: ListLeadsArgs) {
  const params: Record<string, string | number> = {
    page: clampPage(args.page),
    limit: clampLimit(args.limit),
  }
  const search = args.search?.trim()
  if (search) params.search = search.slice(0, 200)
  if (args.status && STATUSES.has(args.status)) params.status = args.status
  if (args.priority && PRIORITIES.has(args.priority)) params.priority = args.priority
  if (args.sourceId?.trim()) params.sourceId = args.sourceId.trim()
  if (args.categoryId?.trim()) params.categoryId = args.categoryId.trim()
  if (args.callStatusId?.trim()) params.callStatusId = args.callStatusId.trim()
  if (args.assignedEmployeeId?.trim()) {
    params.assignedEmployeeId = args.assignedEmployeeId.trim()
  } else if (args.unassigned) {
    params.unassigned = 'true'
  } else if (args.assigned) {
    params.assigned = 'true'
  }
  if (args.view) params.view = args.view
  if (args.createdByEmployeeId?.trim()) params.createdByEmployeeId = args.createdByEmployeeId.trim()
  if (args.createdFrom) params.createdFrom = args.createdFrom
  if (args.createdTo) params.createdTo = args.createdTo
  if (args.calledOn) params.calledOn = args.calledOn
  if (args.calledByEmployeeId?.trim()) params.calledByEmployeeId = args.calledByEmployeeId.trim()
  if (args.needsAction) params.needsAction = 'true'
  if (args.sortOrder) params.sortOrder = args.sortOrder
  return params
}

function pageTags(page: LeadsPage | undefined) {
  return [
    LIST_TAG,
    ...(page?.items ?? []).map((item) => ({ type: 'Lead' as const, id: item.id })),
  ]
}

function invalidateLead(id: string) {
  return [{ type: 'Lead' as const, id }, LIST_TAG, ANALYTICS_TAG] as const
}

function jdTag(id: string) {
  return { type: 'Lead' as const, id: `JDS:${id}` }
}

/** JD fields as multipart; the call-status endpoint prefixes them with `jd`. */
function jdFormData(jd: LeadJdDraft | undefined, prefix: 'jd' | '' = 'jd') {
  const form = new FormData()
  if (!jd) return form
  const key = (name: 'title' | 'text') =>
    prefix ? `${prefix}${name[0]!.toUpperCase()}${name.slice(1)}` : name
  if (jd.title.trim()) form.append(key('title'), jd.title.trim())
  if (jd.text.trim()) form.append(key('text'), jd.text.trim())
  for (const file of jd.files) form.append('files', file, file.name)
  return form
}

export function getLeadErrorMessage(error: unknown, fallback: string): string {
  return getApiErrorMessage(error, fallback)
}

export const leadsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    /** GET /leads */
    listLeads: build.query<LeadsPage, ListLeadsArgs | void>({
      query: (args = {}) => ({
        url: '/leads',
        params: listParams(args ?? {}),
      }),
      transformResponse: (response: ApiResponse<LeadsPage>) => unwrapData(response),
      providesTags: (result) => pageTags(result),
    }),

    /** GET /leads/:id */
    getLead: build.query<BackendLead, string>({
      query: (id) => `/leads/${encodeURIComponent(id)}`,
      transformResponse: (response: ApiResponse<BackendLead>) => unwrapData(response),
      providesTags: (_result, _error, id) => [{ type: 'Lead', id }],
    }),

    /** GET /leads/analytics */
    getLeadAnalytics: build.query<LeadAnalyticsResult, LeadAnalyticsArgs | void>({
      query: (args = {}) => ({
        url: '/leads/analytics',
        params: {
          ...(args?.fromDate ? { fromDate: args.fromDate } : {}),
          ...(args?.toDate ? { toDate: args.toDate } : {}),
        },
      }),
      transformResponse: (response: ApiResponse<LeadAnalyticsResult>) => unwrapData(response),
      providesTags: [ANALYTICS_TAG],
    }),

    /** GET /leads/analytics/employees */
    getLeadEmployeeAnalytics: build.query<
      LeadEmployeeAnalyticsResult,
      LeadEmployeeAnalyticsArgs | void
    >({
      query: (args = {}) => ({
        url: '/leads/analytics/employees',
        params: {
          ...(args?.fromDate ? { fromDate: args.fromDate } : {}),
          ...(args?.toDate ? { toDate: args.toDate } : {}),
          ...(args?.assignedEmployeeId?.trim()
            ? { assignedEmployeeId: args.assignedEmployeeId.trim() }
            : {}),
        },
      }),
      transformResponse: (response: ApiResponse<LeadEmployeeAnalyticsResult>) =>
        unwrapData(response),
      providesTags: [ANALYTICS_TAG],
    }),

    /** POST /leads */
    createLead: build.mutation<BackendLead, CreateLeadBody>({
      query: (body) => ({
        url: '/leads',
        method: 'POST',
        body,
      }),
      transformResponse: (response: ApiResponse<BackendLead>) => unwrapData(response),
      invalidatesTags: [LIST_TAG, ANALYTICS_TAG],
    }),

    /** PATCH /leads/:id */
    updateLead: build.mutation<BackendLead, { id: string; body: UpdateLeadBody }>({
      query: ({ id, body }) => ({
        url: `/leads/${encodeURIComponent(id)}`,
        method: 'PATCH',
        body,
      }),
      transformResponse: (response: ApiResponse<BackendLead>) => unwrapData(response),
      invalidatesTags: (_result, _error, { id }) => [...invalidateLead(id)],
    }),

    /** DELETE /leads/:id */
    deleteLead: build.mutation<{ id: string }, string>({
      query: (id) => ({
        url: `/leads/${encodeURIComponent(id)}`,
        method: 'DELETE',
      }),
      transformResponse: (response: ApiResponse<{ id: string }>) => unwrapData(response),
      invalidatesTags: (_result, _error, id) => [...invalidateLead(id)],
    }),

    /** PATCH /leads/:id/assign */
    assignLead: build.mutation<BackendLead, { id: string; body: AssignLeadBody }>({
      query: ({ id, body }) => ({
        url: `/leads/${encodeURIComponent(id)}/assign`,
        method: 'PATCH',
        body,
      }),
      transformResponse: (response: ApiResponse<BackendLead>) => unwrapData(response),
      invalidatesTags: (_result, _error, { id }) => [...invalidateLead(id)],
    }),

    /** POST /leads/assign/bulk */
    bulkAssignLeads: build.mutation<BulkAssignLeadsResult, BulkAssignLeadsBody>({
      query: (body) => ({
        url: '/leads/assign/bulk',
        method: 'POST',
        body,
      }),
      transformResponse: (response: ApiResponse<BulkAssignLeadsResult>) => unwrapData(response),
      invalidatesTags: (_result, _error, { leadIds }) => [
        LIST_TAG,
        ANALYTICS_TAG,
        ...leadIds.map((id) => ({ type: 'Lead' as const, id })),
      ],
    }),

    /** POST /leads/claim — employee takes pool leads for themselves */
    claimLeads: build.mutation<ClaimLeadsResult, ClaimLeadsBody>({
      query: (body) => ({
        url: '/leads/claim',
        method: 'POST',
        body,
      }),
      transformResponse: (response: ApiResponse<ClaimLeadsResult>) => unwrapData(response),
      invalidatesTags: (_result, _error, { leadIds }) => [
        LIST_TAG,
        ANALYTICS_TAG,
        ...leadIds.map((id) => ({ type: 'Lead' as const, id })),
      ],
    }),

    /** PATCH /leads/call-status/bulk */
    bulkChangeLeadCallStatus: build.mutation<BulkCallStatusResult, BulkCallStatusBody>({
      query: (body) => ({
        url: '/leads/call-status/bulk',
        method: 'PATCH',
        body,
      }),
      transformResponse: (response: ApiResponse<BulkCallStatusResult>) => unwrapData(response),
      invalidatesTags: (_result, _error, { leadIds }) => [
        LIST_TAG,
        ANALYTICS_TAG,
        ...leadIds.map((id) => ({ type: 'Lead' as const, id })),
      ],
    }),

    /** GET /leads/analytics/activity */
    getLeadActivity: build.query<LeadActivityResult, LeadActivityArgs>({
      query: ({ fromDate, toDate, employeeId }) => ({
        url: '/leads/analytics/activity',
        params: { fromDate, toDate, ...(employeeId ? { employeeId } : {}) },
      }),
      transformResponse: (response: ApiResponse<LeadActivityResult>) => unwrapData(response),
      providesTags: [ANALYTICS_TAG],
    }),

    /** GET /leads/analytics/overview — org-wide Overview cards (assigners) */
    getLeadsAdminOverview: build.query<LeadsAdminOverviewResult, void>({
      query: () => '/leads/analytics/overview',
      transformResponse: (response: ApiResponse<LeadsAdminOverviewResult>) => unwrapData(response),
      providesTags: [ANALYTICS_TAG],
    }),

    /** GET /leads/analytics/me — the caller's own lead work */
    getMyLeadOverview: build.query<MyLeadOverviewResult, MyLeadOverviewArgs>({
      query: ({ fromDate, toDate }) => ({
        url: '/leads/analytics/me',
        params: { fromDate, toDate },
      }),
      transformResponse: (response: ApiResponse<MyLeadOverviewResult>) => unwrapData(response),
      providesTags: [ANALYTICS_TAG],
    }),

    /** GET /leads/bulk/template (XLSX) */
    downloadLeadBulkTemplate: build.mutation<Blob, void>({
      query: (): FetchArgs => ({
        url: '/leads/bulk/template',
        responseHandler: (response) => response.blob(),
        cache: 'no-cache',
      }),
    }),

    /** PATCH /leads/:id/call-status (multipart; JD Received needs a JD) */
    changeLeadCallStatus: build.mutation<
      BackendLead,
      { id: string; callStatusId: string; callbackDate?: string; jd?: LeadJdDraft }
    >({
      query: ({ id, callStatusId, callbackDate, jd }) => {
        const form = jdFormData(jd)
        form.append('callStatusId', callStatusId)
        if (callbackDate) form.append('callbackDate', callbackDate)
        return {
          url: `/leads/${encodeURIComponent(id)}/call-status`,
          method: 'PATCH',
          body: form,
        }
      },
      transformResponse: (response: ApiResponse<BackendLead>) => unwrapData(response),
      invalidatesTags: (_result, _error, { id }) => [...invalidateLead(id), jdTag(id)],
    }),

    /** GET /leads/:id/jds */
    listLeadJds: build.query<LeadJd[], string>({
      query: (id) => `/leads/${encodeURIComponent(id)}/jds`,
      transformResponse: (response: ApiResponse<{ items: LeadJd[] }>) =>
        unwrapData(response).items,
      providesTags: (_result, _error, id) => [jdTag(id)],
    }),

    /** POST /leads/:id/jds (multipart) */
    addLeadJd: build.mutation<LeadJd, { id: string; jd: LeadJdDraft }>({
      query: ({ id, jd }) => ({
        url: `/leads/${encodeURIComponent(id)}/jds`,
        method: 'POST',
        body: jdFormData(jd, ''),
      }),
      transformResponse: (response: ApiResponse<LeadJd>) => unwrapData(response),
      invalidatesTags: (_result, _error, { id }) => [...invalidateLead(id), jdTag(id)],
    }),

    /** DELETE /leads/:id/jds/:jdId */
    deleteLeadJd: build.mutation<{ id: string }, { id: string; jdId: string }>({
      query: ({ id, jdId }) => ({
        url: `/leads/${encodeURIComponent(id)}/jds/${encodeURIComponent(jdId)}`,
        method: 'DELETE',
      }),
      transformResponse: (response: ApiResponse<{ id: string }>) => unwrapData(response),
      invalidatesTags: (_result, _error, { id }) => [...invalidateLead(id), jdTag(id)],
    }),

    /** DELETE /leads/:id/jds/:jdId/files/:fileId */
    deleteLeadJdFile: build.mutation<
      { id: string },
      { id: string; jdId: string; fileId: string }
    >({
      query: ({ id, jdId, fileId }) => ({
        url: `/leads/${encodeURIComponent(id)}/jds/${encodeURIComponent(jdId)}/files/${encodeURIComponent(fileId)}`,
        method: 'DELETE',
      }),
      transformResponse: (response: ApiResponse<{ id: string }>) => unwrapData(response),
      invalidatesTags: (_result, _error, { id }) => [jdTag(id)],
    }),

    /** PATCH /leads/:id/status */
    updateLeadStatus: build.mutation<BackendLead, { id: string; body: UpdateLeadStatusBody }>({
      query: ({ id, body }) => ({
        url: `/leads/${encodeURIComponent(id)}/status`,
        method: 'PATCH',
        body,
      }),
      transformResponse: (response: ApiResponse<BackendLead>) => unwrapData(response),
      invalidatesTags: (_result, _error, { id }) => [...invalidateLead(id)],
    }),

    /** PATCH /leads/:id/priority */
    updateLeadPriority: build.mutation<
      BackendLead,
      { id: string; body: UpdateLeadPriorityBody }
    >({
      query: ({ id, body }) => ({
        url: `/leads/${encodeURIComponent(id)}/priority`,
        method: 'PATCH',
        body,
      }),
      transformResponse: (response: ApiResponse<BackendLead>) => unwrapData(response),
      invalidatesTags: (_result, _error, { id }) => [...invalidateLead(id)],
    }),

    /** POST /leads/:id/notes */
    addLeadNote: build.mutation<BackendLead, { id: string; body: AddLeadNoteBody }>({
      query: ({ id, body }) => ({
        url: `/leads/${encodeURIComponent(id)}/notes`,
        method: 'POST',
        body,
      }),
      transformResponse: (response: ApiResponse<BackendLead>) => unwrapData(response),
      invalidatesTags: (_result, _error, { id }) => [...invalidateLead(id)],
    }),

    /** POST /leads/duplicate-check */
    checkLeadDuplicates: build.mutation<DuplicateCheckResult, DuplicateCheckBody>({
      query: (body) => ({
        url: '/leads/duplicate-check',
        method: 'POST',
        body,
      }),
      transformResponse: (response: ApiResponse<DuplicateCheckResult>) => unwrapData(response),
    }),

    /** POST /leads/bulk */
    bulkUploadLeads: build.mutation<BulkUploadResult, FormData>({
      query: (body) => ({
        url: '/leads/bulk',
        method: 'POST',
        body,
      }),
      transformResponse: (response: ApiResponse<BulkUploadResult>) => unwrapData(response),
      invalidatesTags: [LIST_TAG, ANALYTICS_TAG],
    }),

    /** POST /leads/import/sheets */
    importLeadsFromSheets: build.mutation<ImportSheetsResult, ImportSheetsBody | void>({
      query: (body = {}) => ({
        url: '/leads/import/sheets',
        method: 'POST',
        body: body ?? {},
      }),
      transformResponse: (response: ApiResponse<ImportSheetsResult>) => unwrapData(response),
      invalidatesTags: [LIST_TAG, ANALYTICS_TAG, SHEET_SYNC_TAG],
    }),

    /** GET /leads/import/sheets/logs */
    listLeadSheetSyncLogs: build.query<SheetSyncLogsPage, { limit?: number } | void>({
      query: (args = {}) => ({
        url: '/leads/import/sheets/logs',
        params: { limit: args?.limit ?? 10 },
      }),
      transformResponse: (response: ApiResponse<SheetSyncLogsPage>) => unwrapData(response),
      providesTags: [SHEET_SYNC_TAG],
    }),
  }),
})

export const {
  useListLeadsQuery,
  useGetLeadQuery,
  useGetLeadAnalyticsQuery,
  useGetLeadEmployeeAnalyticsQuery,
  useCreateLeadMutation,
  useUpdateLeadMutation,
  useDeleteLeadMutation,
  useAssignLeadMutation,
  useBulkAssignLeadsMutation,
  useChangeLeadCallStatusMutation,
  useClaimLeadsMutation,
  useBulkChangeLeadCallStatusMutation,
  useGetLeadActivityQuery,
  useGetMyLeadOverviewQuery,
  useGetLeadsAdminOverviewQuery,
  useDownloadLeadBulkTemplateMutation,
  useListLeadJdsQuery,
  useAddLeadJdMutation,
  useDeleteLeadJdMutation,
  useDeleteLeadJdFileMutation,
  useUpdateLeadStatusMutation,
  useUpdateLeadPriorityMutation,
  useAddLeadNoteMutation,
  useCheckLeadDuplicatesMutation,
  useBulkUploadLeadsMutation,
  useImportLeadsFromSheetsMutation,
  useListLeadSheetSyncLogsQuery,
  useLazyListLeadsQuery,
  useLazyGetLeadQuery,
} = leadsApi

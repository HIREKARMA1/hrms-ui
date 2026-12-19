import type { FetchArgs } from '@reduxjs/toolkit/query'

import { baseApi } from '@/services/api/baseApi'
import { getApiErrorMessage } from '@/services/api/errors'
import { unwrapData, type ApiResponse } from '@/services/api/types'

import type {
  CreateWorksheetSlotBody,
  PatchWorksheetSettingsBody,
  UpdateWorksheetSlotBody,
  WorksheetCategory,
  WorksheetDay,
  WorksheetDayWithAccess,
  WorksheetEditRequest,
  WorksheetEditRequestDetail,
  WorksheetEditRequestSummary,
  WorksheetEditRequestTab,
  WorksheetEmployeeBrief,
  WorksheetGrid,
  WorksheetGridQuery,
  WorksheetHistoryMetrics,
  WorksheetMyEditRequestBrief,
  WorksheetSettings,
} from './worksheetsApi.types'

export type MyWorksheetDaysResponse = {
  items: WorksheetDay[]
  history: WorksheetHistoryMetrics
  settings: WorksheetSettings
  today?: string
  editRequests?: WorksheetMyEditRequestBrief[]
  /** Weekly offs and holidays in the requested range. */
  offDays?: Array<{ date: string; reason: string }>
}

function cleanParams<T extends object>(params: T): Record<string, string | number> {
  const out: Record<string, string | number> = {}
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue
    out[key] = value as string | number
  }
  return out
}

const DAY_TAG = { type: 'Worksheet' as const, id: 'LIST' }
const GRID_TAG = { type: 'Worksheet' as const, id: 'GRID' }
const EDIT_REQUESTS_TAG = { type: 'Worksheet' as const, id: 'EDIT_REQUESTS' }
const SETTINGS_TAG = { type: 'WorksheetSettings' as const, id: 'SINGLE' }
const CATEGORY_TAG = { type: 'WorksheetCategory' as const, id: 'LIST' }

export function getWorksheetErrorMessage(error: unknown, fallback: string) {
  return getApiErrorMessage(error, fallback)
}

export const worksheetsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getWorksheetSettings: build.query<WorksheetSettings, void>({
      query: () => '/worksheets/settings',
      transformResponse: (response: ApiResponse<WorksheetSettings>) =>
        unwrapData(response),
      providesTags: [SETTINGS_TAG],
    }),

    patchWorksheetSettings: build.mutation<WorksheetSettings, PatchWorksheetSettingsBody>({
      query: (body) => ({
        url: '/worksheets/settings',
        method: 'PATCH',
        body,
      }),
      transformResponse: (response: ApiResponse<WorksheetSettings>) =>
        unwrapData(response),
      invalidatesTags: [SETTINGS_TAG, DAY_TAG],
    }),

    listWorksheetCategories: build.query<{ items: WorksheetCategory[] }, void>({
      query: () => '/worksheets/categories',
      transformResponse: (response: ApiResponse<{ items: WorksheetCategory[] }>) =>
        unwrapData(response),
      providesTags: [CATEGORY_TAG],
    }),

    createWorksheetCategory: build.mutation<
      WorksheetCategory,
      { name: string; sortOrder?: number; isActive?: boolean }
    >({
      query: (body) => ({
        url: '/worksheets/categories',
        method: 'POST',
        body,
      }),
      transformResponse: (response: ApiResponse<WorksheetCategory>) =>
        unwrapData(response),
      invalidatesTags: [CATEGORY_TAG],
    }),

    updateWorksheetCategory: build.mutation<
      WorksheetCategory,
      { id: string; name?: string; sortOrder?: number; isActive?: boolean }
    >({
      query: ({ id, ...body }) => ({
        url: `/worksheets/categories/${encodeURIComponent(id)}`,
        method: 'PATCH',
        body,
      }),
      transformResponse: (response: ApiResponse<WorksheetCategory>) =>
        unwrapData(response),
      invalidatesTags: [CATEGORY_TAG],
    }),

    listMyWorksheetDays: build.query<MyWorksheetDaysResponse, { from: string; to: string }>({
      query: ({ from, to }) => ({
        url: '/worksheets/me',
        params: { from, to },
      }),
      transformResponse: (response: ApiResponse<MyWorksheetDaysResponse>) =>
        unwrapData(response),
      providesTags: [DAY_TAG, EDIT_REQUESTS_TAG],
    }),

    getMyWorksheetDay: build.query<WorksheetDayWithAccess, string>({
      query: (date) => `/worksheets/me/${encodeURIComponent(date)}`,
      transformResponse: (response: ApiResponse<WorksheetDayWithAccess>) =>
        unwrapData(response),
      providesTags: (_result, _error, date) => [
        { type: 'Worksheet', id: date },
        DAY_TAG,
      ],
    }),

    patchMyWorksheetDay: build.mutation<
      WorksheetDay,
      { date: string; summary?: string | null }
    >({
      query: ({ date, summary }) => ({
        url: `/worksheets/me/${encodeURIComponent(date)}`,
        method: 'PATCH',
        body: { summary },
      }),
      transformResponse: (response: ApiResponse<WorksheetDay>) => unwrapData(response),
      invalidatesTags: (_result, _error, arg) => [
        { type: 'Worksheet', id: arg.date },
        DAY_TAG,
      ],
    }),

    createMyWorksheetSlot: build.mutation<
      WorksheetDay,
      { date: string; body: CreateWorksheetSlotBody }
    >({
      query: ({ date, body }) => ({
        url: `/worksheets/me/${encodeURIComponent(date)}/slots`,
        method: 'POST',
        body,
      }),
      transformResponse: (response: ApiResponse<WorksheetDay>) => unwrapData(response),
      invalidatesTags: (_result, _error, arg) => [
        { type: 'Worksheet', id: arg.date },
        DAY_TAG,
      ],
    }),

    updateMyWorksheetSlot: build.mutation<
      WorksheetDay,
      { date: string; slotId: string; body: UpdateWorksheetSlotBody }
    >({
      query: ({ date, slotId, body }) => ({
        url: `/worksheets/me/${encodeURIComponent(date)}/slots/${encodeURIComponent(slotId)}`,
        method: 'PUT',
        body,
      }),
      transformResponse: (response: ApiResponse<WorksheetDay>) => unwrapData(response),
      invalidatesTags: (_result, _error, arg) => [
        { type: 'Worksheet', id: arg.date },
        DAY_TAG,
      ],
    }),

    deleteMyWorksheetSlot: build.mutation<
      WorksheetDay,
      { date: string; slotId: string }
    >({
      query: ({ date, slotId }) => ({
        url: `/worksheets/me/${encodeURIComponent(date)}/slots/${encodeURIComponent(slotId)}`,
        method: 'DELETE',
      }),
      transformResponse: (response: ApiResponse<WorksheetDay>) => unwrapData(response),
      invalidatesTags: (_result, _error, arg) => [
        { type: 'Worksheet', id: arg.date },
        DAY_TAG,
      ],
    }),

    submitMyWorksheetDay: build.mutation<WorksheetDay, string>({
      query: (date) => ({
        url: `/worksheets/me/${encodeURIComponent(date)}/submit`,
        method: 'POST',
      }),
      transformResponse: (response: ApiResponse<WorksheetDay>) => unwrapData(response),
      invalidatesTags: (_result, _error, date) => [
        { type: 'Worksheet', id: date },
        DAY_TAG,
      ],
    }),

    listWorksheetEmployees: build.query<
      { items: WorksheetEmployeeBrief[] },
      { search?: string } | void
    >({
      query: (args) => ({
        url: '/worksheets/employees',
        params: args?.search ? { search: args.search } : undefined,
      }),
      transformResponse: (response: ApiResponse<{ items: WorksheetEmployeeBrief[] }>) =>
        unwrapData(response),
    }),

    listEmployeeWorksheetDays: build.query<
      { items: WorksheetDay[]; history: WorksheetHistoryMetrics },
      { employeeId: string; from: string; to: string }
    >({
      query: ({ employeeId, from, to }) => ({
        url: `/worksheets/employees/${encodeURIComponent(employeeId)}`,
        params: { from, to },
      }),
      transformResponse: (
        response: ApiResponse<{ items: WorksheetDay[]; history: WorksheetHistoryMetrics }>,
      ) => unwrapData(response),
      providesTags: [DAY_TAG],
    }),

    getEmployeeWorksheetDay: build.query<
      WorksheetDay,
      { employeeId: string; date: string }
    >({
      query: ({ employeeId, date }) =>
        `/worksheets/employees/${encodeURIComponent(employeeId)}/${encodeURIComponent(date)}`,
      transformResponse: (response: ApiResponse<WorksheetDay>) => unwrapData(response),
      providesTags: (_result, _error, arg) => [
        { type: 'Worksheet', id: `${arg.employeeId}:${arg.date}` },
      ],
    }),

    getWorksheetGrid: build.query<WorksheetGrid, WorksheetGridQuery>({
      query: (params) => ({ url: '/worksheets/grid', params: cleanParams(params) }),
      transformResponse: (response: ApiResponse<WorksheetGrid>) => unwrapData(response),
      providesTags: [DAY_TAG, GRID_TAG],
    }),

    exportWorksheetGrid: build.mutation<Blob, WorksheetGridQuery>({
      query: (params): FetchArgs => ({
        url: '/worksheets/export',
        params: cleanParams(params),
        responseHandler: (response) => response.blob(),
        cache: 'no-cache',
      }),
    }),

    createWorksheetEditRequest: build.mutation<
      WorksheetEditRequest,
      { date: string; reason: string }
    >({
      query: (body) => ({ url: '/worksheets/me/edit-requests', method: 'POST', body }),
      transformResponse: (response: ApiResponse<WorksheetEditRequest>) => unwrapData(response),
      invalidatesTags: (_result, _error, arg) => [
        EDIT_REQUESTS_TAG,
        { type: 'Worksheet', id: arg.date },
      ],
    }),

    listMyWorksheetEditRequests: build.query<{ items: WorksheetEditRequest[] }, void>({
      query: () => '/worksheets/me/edit-requests',
      transformResponse: (response: ApiResponse<{ items: WorksheetEditRequest[] }>) =>
        unwrapData(response),
      providesTags: [EDIT_REQUESTS_TAG],
    }),

    cancelWorksheetEditRequest: build.mutation<WorksheetEditRequest, { id: string; date: string }>({
      query: ({ id }) => ({
        url: `/worksheets/me/edit-requests/${encodeURIComponent(id)}/cancel`,
        method: 'POST',
      }),
      transformResponse: (response: ApiResponse<WorksheetEditRequest>) => unwrapData(response),
      invalidatesTags: (_result, _error, arg) => [
        EDIT_REQUESTS_TAG,
        { type: 'Worksheet', id: arg.date },
      ],
    }),

    listWorksheetEditRequests: build.query<
      { items: WorksheetEditRequest[]; meta: { page: number; limit: number; total: number } },
      { status: WorksheetEditRequestTab; departmentId?: string; search?: string; page?: number }
    >({
      query: (params) => ({ url: '/worksheets/edit-requests', params: cleanParams(params) }),
      transformResponse: (
        response: ApiResponse<{
          items: WorksheetEditRequest[]
          meta: { page: number; limit: number; total: number }
        }>,
      ) => unwrapData(response),
      providesTags: [EDIT_REQUESTS_TAG],
    }),

    getWorksheetEditRequestSummary: build.query<
      WorksheetEditRequestSummary,
      { departmentId?: string; search?: string } | void
    >({
      query: (params) => ({
        url: '/worksheets/edit-requests/summary',
        params: params ? cleanParams(params) : undefined,
      }),
      transformResponse: (response: ApiResponse<WorksheetEditRequestSummary>) =>
        unwrapData(response),
      providesTags: [EDIT_REQUESTS_TAG],
    }),

    getWorksheetEditRequest: build.query<WorksheetEditRequestDetail, string>({
      query: (id) => `/worksheets/edit-requests/${encodeURIComponent(id)}`,
      transformResponse: (response: ApiResponse<WorksheetEditRequestDetail>) =>
        unwrapData(response),
      providesTags: (_result, _error, id) => [{ type: 'Worksheet', id: `EDIT_REQUEST:${id}` }],
    }),

    approveWorksheetEditRequest: build.mutation<
      WorksheetEditRequest,
      { id: string; hours: 24 | 48 | 72; remark?: string }
    >({
      query: ({ id, ...body }) => ({
        url: `/worksheets/edit-requests/${encodeURIComponent(id)}/approve`,
        method: 'POST',
        body,
      }),
      transformResponse: (response: ApiResponse<WorksheetEditRequest>) => unwrapData(response),
      invalidatesTags: (_result, _error, arg) => [
        EDIT_REQUESTS_TAG,
        { type: 'Worksheet', id: `EDIT_REQUEST:${arg.id}` },
      ],
    }),

    rejectWorksheetEditRequest: build.mutation<
      WorksheetEditRequest,
      { id: string; remark?: string }
    >({
      query: ({ id, ...body }) => ({
        url: `/worksheets/edit-requests/${encodeURIComponent(id)}/reject`,
        method: 'POST',
        body,
      }),
      transformResponse: (response: ApiResponse<WorksheetEditRequest>) => unwrapData(response),
      invalidatesTags: (_result, _error, arg) => [
        EDIT_REQUESTS_TAG,
        { type: 'Worksheet', id: `EDIT_REQUEST:${arg.id}` },
      ],
    }),
  }),
})

export const {
  useGetWorksheetSettingsQuery,
  usePatchWorksheetSettingsMutation,
  useListWorksheetCategoriesQuery,
  useCreateWorksheetCategoryMutation,
  useUpdateWorksheetCategoryMutation,
  useListMyWorksheetDaysQuery,
  useGetMyWorksheetDayQuery,
  usePatchMyWorksheetDayMutation,
  useCreateMyWorksheetSlotMutation,
  useUpdateMyWorksheetSlotMutation,
  useDeleteMyWorksheetSlotMutation,
  useSubmitMyWorksheetDayMutation,
  useListWorksheetEmployeesQuery,
  useListEmployeeWorksheetDaysQuery,
  useGetEmployeeWorksheetDayQuery,
  useGetWorksheetGridQuery,
  useExportWorksheetGridMutation,
  useCreateWorksheetEditRequestMutation,
  useListMyWorksheetEditRequestsQuery,
  useCancelWorksheetEditRequestMutation,
  useListWorksheetEditRequestsQuery,
  useGetWorksheetEditRequestSummaryQuery,
  useGetWorksheetEditRequestQuery,
  useApproveWorksheetEditRequestMutation,
  useRejectWorksheetEditRequestMutation,
} = worksheetsApi

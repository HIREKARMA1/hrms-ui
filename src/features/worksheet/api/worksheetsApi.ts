import { baseApi } from '@/services/api/baseApi'
import { getApiErrorMessage } from '@/services/api/errors'
import { unwrapData, type ApiResponse } from '@/services/api/types'

import type {
  CreateWorksheetSlotBody,
  PatchWorksheetSettingsBody,
  UpdateWorksheetSlotBody,
  WorksheetCategory,
  WorksheetDay,
  WorksheetEmployeeBrief,
  WorksheetHistoryMetrics,
  WorksheetSettings,
} from './worksheetsApi.types'

const DAY_TAG = { type: 'Worksheet' as const, id: 'LIST' }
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

    listMyWorksheetDays: build.query<
      {
        items: WorksheetDay[]
        history: WorksheetHistoryMetrics
        settings: WorksheetSettings
      },
      { from: string; to: string }
    >({
      query: ({ from, to }) => ({
        url: '/worksheets/me',
        params: { from, to },
      }),
      transformResponse: (
        response: ApiResponse<{
          items: WorksheetDay[]
          history: WorksheetHistoryMetrics
          settings: WorksheetSettings
        }>,
      ) => unwrapData(response),
      providesTags: [DAY_TAG],
    }),

    getMyWorksheetDay: build.query<WorksheetDay, string>({
      query: (date) => `/worksheets/me/${encodeURIComponent(date)}`,
      transformResponse: (response: ApiResponse<WorksheetDay>) => unwrapData(response),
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
} = worksheetsApi

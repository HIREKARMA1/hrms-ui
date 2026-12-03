/**
 * RTK Query client for Lead Call Statuses (`/lead-call-statuses`).
 */
import { baseApi } from '@/services/api/baseApi'
import { getApiErrorMessage } from '@/services/api/errors'
import { unwrapData, type ApiResponse } from '@/services/api/types'

import type {
  BackendLeadCallStatus,
  CreateLeadCallStatusBody,
  LeadCallStatusesPage,
  ListLeadCallStatusesArgs,
  UpdateLeadCallStatusBody,
} from './leadCallStatusesApi.types'

const LIST_TAG = { type: 'LeadCallStatus' as const, id: 'LIST' }

function listParams(args: ListLeadCallStatusesArgs | void) {
  const params: Record<string, boolean> = {}
  if (args?.isActive !== undefined) params.isActive = args.isActive
  return params
}

export function getLeadCallStatusErrorMessage(error: unknown, fallback: string): string {
  return getApiErrorMessage(error, fallback)
}

export const leadCallStatusesApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listLeadCallStatuses: build.query<LeadCallStatusesPage, ListLeadCallStatusesArgs | void>({
      query: (args) => ({
        url: '/lead-call-statuses',
        params: listParams(args),
      }),
      transformResponse: (response: ApiResponse<LeadCallStatusesPage>) => unwrapData(response),
      providesTags: (result) => [
        LIST_TAG,
        ...(result?.items ?? []).map((item) => ({
          type: 'LeadCallStatus' as const,
          id: item.id,
        })),
      ],
    }),

    createLeadCallStatus: build.mutation<BackendLeadCallStatus, CreateLeadCallStatusBody>({
      query: (body) => ({
        url: '/lead-call-statuses',
        method: 'POST',
        body: {
          code: body.code.trim().toUpperCase().replace(/\s+/g, '_'),
          name: body.name.trim(),
          ...(body.description?.trim() ? { description: body.description.trim() } : {}),
          ...(body.sortOrder !== undefined ? { sortOrder: body.sortOrder } : {}),
          ...(body.isActive !== undefined ? { isActive: body.isActive } : {}),
        },
      }),
      transformResponse: (response: ApiResponse<BackendLeadCallStatus>) => unwrapData(response),
      invalidatesTags: [LIST_TAG],
    }),

    updateLeadCallStatus: build.mutation<
      BackendLeadCallStatus,
      { id: string; body: UpdateLeadCallStatusBody }
    >({
      query: ({ id, body }) => ({
        url: `/lead-call-statuses/${encodeURIComponent(id)}`,
        method: 'PATCH',
        body,
      }),
      transformResponse: (response: ApiResponse<BackendLeadCallStatus>) => unwrapData(response),
      invalidatesTags: (_result, _error, { id }) => [LIST_TAG, { type: 'LeadCallStatus', id }],
    }),
  }),
})

export const {
  useListLeadCallStatusesQuery,
  useCreateLeadCallStatusMutation,
  useUpdateLeadCallStatusMutation,
} = leadCallStatusesApi

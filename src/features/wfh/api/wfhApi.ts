/**
 * RTK Query: work from home (`WfhController`) — company WFH days, WFH requests, web check-in / out.
 */
import { baseApi } from '@/services/api/baseApi'
import { unwrapData, type ApiResponse } from '@/services/api/types'

import type {
  CreateWfhRequestBody,
  WebPunch,
  WfhDay,
  WfhDayBody,
  WfhDaysQuery,
  WfhRequest,
  WfhRequestList,
  WfhRequestsQuery,
  WfhToday,
} from '../types/wfh.types'

const WFH_DAYS_TAG = { type: 'Attendance' as const, id: 'WFH_DAYS' }
const WFH_REQUESTS_TAG = { type: 'Attendance' as const, id: 'WFH_REQUESTS' }
const WFH_TODAY_TAG = { type: 'Attendance' as const, id: 'WFH_TODAY' }
const ATTENDANCE_REPORT_TAG = { type: 'Attendance' as const, id: 'ATTENDANCE_REPORT' }

const requestParams = (arg: WfhRequestsQuery | void) => ({
  page: arg?.page ?? 1,
  limit: arg?.limit ?? 50,
  ...(arg?.status ? { status: arg.status } : {}),
})

const photoForm = (photo: Blob) => {
  const form = new FormData()
  const type = photo.type || 'image/jpeg'
  form.append('photo', photo, `punch.${type.split('/')[1] ?? 'jpg'}`)
  return form
}

export const wfhApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listWfhDays: build.query<WfhDay[], WfhDaysQuery | void>({
      query: (arg) => ({
        url: '/wfh/days',
        params: {
          ...(arg?.fromDate ? { fromDate: arg.fromDate } : {}),
          ...(arg?.toDate ? { toDate: arg.toDate } : {}),
          ...(arg?.includeInactive ? { includeInactive: 'true' } : {}),
        },
      }),
      transformResponse: (response: ApiResponse<WfhDay[]>) => unwrapData(response) ?? [],
      providesTags: [WFH_DAYS_TAG],
    }),
    createWfhDay: build.mutation<WfhDay, WfhDayBody>({
      query: (body) => ({ url: '/wfh/days', method: 'POST', body }),
      transformResponse: (response: ApiResponse<WfhDay>) => unwrapData(response),
      invalidatesTags: [WFH_DAYS_TAG, WFH_TODAY_TAG, ATTENDANCE_REPORT_TAG],
    }),
    updateWfhDay: build.mutation<WfhDay, { id: string; body: WfhDayBody }>({
      query: ({ id, body }) => ({ url: `/wfh/days/${encodeURIComponent(id)}`, method: 'PATCH', body }),
      transformResponse: (response: ApiResponse<WfhDay>) => unwrapData(response),
      invalidatesTags: [WFH_DAYS_TAG, WFH_TODAY_TAG, ATTENDANCE_REPORT_TAG],
    }),
    deactivateWfhDay: build.mutation<WfhDay, string>({
      query: (id) => ({ url: `/wfh/days/${encodeURIComponent(id)}`, method: 'DELETE' }),
      transformResponse: (response: ApiResponse<WfhDay>) => unwrapData(response),
      invalidatesTags: [WFH_DAYS_TAG, WFH_TODAY_TAG, ATTENDANCE_REPORT_TAG],
    }),

    createWfhRequest: build.mutation<WfhRequest, CreateWfhRequestBody>({
      query: (body) => ({ url: '/wfh/requests', method: 'POST', body }),
      transformResponse: (response: ApiResponse<WfhRequest>) => unwrapData(response),
      invalidatesTags: [WFH_REQUESTS_TAG],
    }),
    listMyWfhRequests: build.query<WfhRequestList, WfhRequestsQuery | void>({
      query: (arg) => ({ url: '/wfh/requests/me', params: requestParams(arg) }),
      transformResponse: (response: ApiResponse<WfhRequestList>) => unwrapData(response),
      providesTags: [WFH_REQUESTS_TAG],
    }),
    listWfhRequestsForReview: build.query<WfhRequestList, WfhRequestsQuery | void>({
      query: (arg) => ({ url: '/wfh/requests', params: requestParams(arg) }),
      transformResponse: (response: ApiResponse<WfhRequestList>) => unwrapData(response),
      providesTags: [WFH_REQUESTS_TAG],
    }),
    approveWfhRequest: build.mutation<WfhRequest, { id: string; reason?: string }>({
      query: ({ id, reason }) => ({
        url: `/wfh/requests/${encodeURIComponent(id)}/approve`,
        method: 'POST',
        body: reason ? { reason } : {},
      }),
      transformResponse: (response: ApiResponse<WfhRequest>) => unwrapData(response),
      invalidatesTags: [WFH_REQUESTS_TAG, WFH_TODAY_TAG, ATTENDANCE_REPORT_TAG],
    }),
    rejectWfhRequest: build.mutation<WfhRequest, { id: string; reason: string }>({
      query: ({ id, reason }) => ({
        url: `/wfh/requests/${encodeURIComponent(id)}/reject`,
        method: 'POST',
        body: { reason },
      }),
      transformResponse: (response: ApiResponse<WfhRequest>) => unwrapData(response),
      invalidatesTags: [WFH_REQUESTS_TAG],
    }),
    cancelWfhRequest: build.mutation<WfhRequest, string>({
      query: (id) => ({ url: `/wfh/requests/${encodeURIComponent(id)}/cancel`, method: 'POST' }),
      transformResponse: (response: ApiResponse<WfhRequest>) => unwrapData(response),
      invalidatesTags: [WFH_REQUESTS_TAG],
    }),

    getWfhToday: build.query<WfhToday, void>({
      query: () => ({ url: '/wfh/today' }),
      transformResponse: (response: ApiResponse<WfhToday>) => unwrapData(response),
      providesTags: [WFH_TODAY_TAG],
    }),
    wfhCheckIn: build.mutation<WebPunch, Blob>({
      query: (photo) => ({ url: '/wfh/punch/check-in', method: 'POST', body: photoForm(photo) }),
      transformResponse: (response: ApiResponse<WebPunch>) => unwrapData(response),
      invalidatesTags: [WFH_TODAY_TAG, ATTENDANCE_REPORT_TAG],
    }),
    wfhCheckOut: build.mutation<WebPunch, Blob>({
      query: (photo) => ({ url: '/wfh/punch/check-out', method: 'POST', body: photoForm(photo) }),
      transformResponse: (response: ApiResponse<WebPunch>) => unwrapData(response),
      invalidatesTags: [WFH_TODAY_TAG, ATTENDANCE_REPORT_TAG],
    }),
  }),
})

export const {
  useListWfhDaysQuery,
  useCreateWfhDayMutation,
  useUpdateWfhDayMutation,
  useDeactivateWfhDayMutation,
  useCreateWfhRequestMutation,
  useListMyWfhRequestsQuery,
  useListWfhRequestsForReviewQuery,
  useApproveWfhRequestMutation,
  useRejectWfhRequestMutation,
  useCancelWfhRequestMutation,
  useGetWfhTodayQuery,
  useWfhCheckInMutation,
  useWfhCheckOutMutation,
} = wfhApi

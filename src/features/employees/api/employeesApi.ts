import { env } from '@/config/env'
import { baseApi } from '@/services/api/baseApi'
import { getApiErrorMessage } from '@/services/api/errors'
import { unwrapData, type ApiResponse } from '@/services/api/types'

import type {
  BackendDeleteEmployeeResult,
  BackendEmployee,
  BackendEmployeeDocument,
  BackendEmployeeWithSync,
  DeviceSyncOutcome,
  EmployeePage,
  EmployeeSummary,
  BackendDocumentType,
  UpdateEmployeeBody,
  EmployeeSheetCandidatesResult,
  EmployeeSheetColumnsResult,
  ImportEmployeeSheetBody,
  RemoveEmployeeSheetImportFieldsBody,
} from './employeeApi.types'
import { mapEmployee, mapEmployeePage, type EmployeeRecord } from './employeeMappers'

export const EMPLOYEE_PAGE_SIZE = 20
/** Server-side `take` limit (listEmployeesSchema / searchEmployeesSchema). */
export const EMPLOYEE_MAX_TAKE = 100

export type EmployeeListArgs = { skip?: number; take?: number }
export type EmployeeSearchArgs = EmployeeListArgs & { q: string }

/** Mutation result normalised to the mapped record plus any device sync outcome. */
export type EmployeeMutationResult = {
  record: EmployeeRecord
  deviceSync: DeviceSyncOutcome | null
}

export type EmployeeDeleteResult = {
  employeeId: string
  name: string
  deviceSync: DeviceSyncOutcome
}

/**
 * PATCH /employees/me body. My Profile (employee) sends `photoUrl` only; other fields
 * are HR/admin concerns via PATCH /employees/:id.
 */
export type UpdateMyEmployeeProfileBody = Pick<
  UpdateEmployeeBody,
  | 'firstName'
  | 'lastName'
  | 'phone'
  | 'bloodGroup'
  | 'dateOfBirth'
  | 'gender'
  | 'maritalStatus'
  | 'nationality'
  | 'photoUrl'
>

function clampTake(take: number | undefined) {
  return Math.min(Math.max(take ?? EMPLOYEE_PAGE_SIZE, 1), EMPLOYEE_MAX_TAKE)
}

function isWithSync(value: unknown): value is BackendEmployeeWithSync {
  return (
    typeof value === 'object' &&
    value !== null &&
    'employee' in value &&
    'sync' in value
  )
}

function isApiEnvelope(value: unknown): value is ApiResponse<unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    'success' in value &&
    'data' in value
  )
}

/** Bare employee, `{ employee }`, or standard `{ success, data }` envelope (and nested). */
export function coerceBackendEmployee(response: unknown): BackendEmployee {
  let current: unknown = response
  for (let depth = 0; depth < 4; depth += 1) {
    if (isWithSync(current)) {
      return current.employee
    }
    if (isApiEnvelope(current)) {
      current = current.data
      continue
    }
    if (
      typeof current === 'object' &&
      current !== null &&
      'employee' in current &&
      typeof (current as { employee: unknown }).employee === 'object' &&
      (current as { employee: unknown }).employee !== null
    ) {
      current = (current as { employee: unknown }).employee
      continue
    }
    break
  }
  return current as BackendEmployee
}

/** PATCH returns a bare employee, or `{ employee, sync }` when device fields changed. */
export function normaliseEmployeeMutation(
  response: BackendEmployee | BackendEmployeeWithSync | unknown,
  apiBaseUrl = env.apiBaseUrl,
): EmployeeMutationResult {
  const resolveWithSync = (value: BackendEmployeeWithSync): EmployeeMutationResult => ({
    record: mapEmployee(value.employee, apiBaseUrl),
    deviceSync: value.sync?.device ?? null,
  })
  if (isWithSync(response)) {
    return resolveWithSync(response)
  }
  if (isApiEnvelope(response)) {
    const inner = response.data
    if (isWithSync(inner)) return resolveWithSync(inner)
  }
  return { record: mapEmployee(coerceBackendEmployee(response), apiBaseUrl), deviceSync: null }
}

const CONFLICT_FIELD_LABELS: Record<string, string> = {
  employeeCode: 'Employee code',
  email: 'Work email',
  aadhaar: 'Aadhaar',
  pan: 'PAN',
}

/** `getApiErrorMessage` plus the field names from a 409 `{ message, conflicts }` body. */
export function getEmployeeErrorMessage(error: unknown, fallback: string): string {
  const message = getApiErrorMessage(error, fallback)
  if (typeof error !== 'object' || error === null || !('status' in error)) return message
  const { status, data } = error as { status: unknown; data?: { conflicts?: unknown } }
  if (status !== 409 || !Array.isArray(data?.conflicts) || data.conflicts.length === 0) {
    return message
  }
  const fields = data.conflicts
    .filter((field): field is string => typeof field === 'string')
    .map((field) => CONFLICT_FIELD_LABELS[field] ?? field)
  return fields.length ? `${message}: ${fields.join(', ')}.` : message
}

const LIST_TAG = { type: 'Employee' as const, id: 'LIST' }
const SUMMARY_TAG = { type: 'Employee' as const, id: 'SUMMARY' }

function pageTags(page: EmployeePage<EmployeeRecord> | undefined) {
  return [
    LIST_TAG,
    ...(page?.items ?? []).map((item) => ({ type: 'Employee' as const, id: item.server.id })),
  ]
}

export const employeesApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    /** GET /employees?skip&take (employees:read). Newest first. */
    listEmployees: build.query<EmployeePage<EmployeeRecord>, EmployeeListArgs>({
      query: ({ skip = 0, take } = {}) => ({
        url: '/employees',
        params: { skip: Math.max(skip, 0), take: clampTake(take) },
      }),
      transformResponse: (response: EmployeePage<BackendEmployee>) =>
        mapEmployeePage(response, env.apiBaseUrl),
      providesTags: (result) => pageTags(result),
    }),

    /** GET /employees/search?q&skip&take (employees:read). */
    searchEmployees: build.query<EmployeePage<EmployeeRecord>, EmployeeSearchArgs>({
      query: ({ q, skip = 0, take }) => ({
        url: '/employees/search',
        params: { q: q.trim(), skip: Math.max(skip, 0), take: clampTake(take) },
      }),
      transformResponse: (response: EmployeePage<BackendEmployee>) =>
        mapEmployeePage(response, env.apiBaseUrl),
      providesTags: (result) => pageTags(result),
    }),

    /** GET /employees/:id (employees:read). */
    getEmployee: build.query<EmployeeRecord, string>({
      query: (id) => `/employees/${encodeURIComponent(id)}`,
      transformResponse: (response: unknown) => mapEmployee(coerceBackendEmployee(response), env.apiBaseUrl),
      providesTags: (_result, _error, id) => [{ type: 'Employee', id }],
    }),

    /** GET /employees/me — signed-in employee self-service profile. */
    getMyEmployeeProfile: build.query<EmployeeRecord, void>({
      query: () => '/employees/me',
      transformResponse: (response: unknown) =>
        mapEmployee(coerceBackendEmployee(response), env.apiBaseUrl),
      providesTags: (result) => result ? [{ type: 'Employee' as const, id: result.server.id }] : [],
    }),

    /** POST /employees, multipart (employees:create). Build the body with `buildCreateFormData`. */
    createEmployee: build.mutation<EmployeeMutationResult, FormData>({
      query: (body) => ({ url: '/employees', method: 'POST', body }),
      transformResponse: (response: BackendEmployeeWithSync) => normaliseEmployeeMutation(response),
      invalidatesTags: [LIST_TAG, SUMMARY_TAG],
    }),

    /** PATCH /employees/:id, JSON (employees:update). Build the body with `buildUpdatePayload`. */
    updateEmployee: build.mutation<EmployeeMutationResult, { id: string; body: UpdateEmployeeBody }>({
      query: ({ id, body }) => ({
        url: `/employees/${encodeURIComponent(id)}`,
        method: 'PATCH',
        body,
      }),
      transformResponse: (response: BackendEmployee | BackendEmployeeWithSync) =>
        normaliseEmployeeMutation(response),
      invalidatesTags: (_result, _error, { id }) => [{ type: 'Employee', id }, LIST_TAG, SUMMARY_TAG],
    }),

    /** PATCH /employees/me — signed-in employee self-service profile update. */
    updateMyEmployeeProfile: build.mutation<EmployeeMutationResult, UpdateMyEmployeeProfileBody>({
      query: (body) => ({ url: '/employees/me', method: 'PATCH', body }),
      transformResponse: (response: unknown) => normaliseEmployeeMutation(response),
      invalidatesTags: (result) => result
        ? [{ type: 'Employee' as const, id: result.record.server.id }, LIST_TAG]
        : [],
    }),

    /** POST /employees/:id/documents (employees:update), scoped to one employee and type. */
    uploadEmployeeDocument: build.mutation<
      BackendEmployeeDocument,
      { id: string; type: BackendDocumentType; file: File }
    >({
      query: ({ id, type, file }) => {
        const body = new FormData()
        body.append('type', type)
        body.append('file', file, file.name)
        return {
          url: `/employees/${encodeURIComponent(id)}/documents`,
          method: 'POST',
          body,
        }
      },
      invalidatesTags: (_result, _error, { id }) => [{ type: 'Employee', id }, LIST_TAG],
    }),

    /**
     * DELETE /employees/:id (employees:delete). Hard delete from the HRMS
     * database, and from the TimeWatch device when a deviceId is linked.
     */
    deleteEmployee: build.mutation<EmployeeDeleteResult, string>({
      query: (id) => ({ url: `/employees/${encodeURIComponent(id)}`, method: 'DELETE' }),
      transformResponse: (response: BackendDeleteEmployeeResult) => {
        const employee = response?.employee
        if (!employee?.id) {
          throw new Error('Delete succeeded but response was missing employee details')
        }
        return {
          employeeId: employee.id,
          name: `${employee.firstName ?? ''} ${employee.lastName ?? ''}`.trim() || 'Employee',
          deviceSync: response.sync?.device ?? {
            status: 'skipped' as const,
            message:
              response.message ??
              'TimeWatch device punch data is not changed',
          },
        }
      },
      invalidatesTags: (_result, _error, id) => [{ type: 'Employee', id }, LIST_TAG, SUMMARY_TAG],
    }),

    /** POST /employees/:id/sync-device?mode&verify (employees:sync_device). */
    syncEmployeeDevice: build.mutation<
      EmployeeMutationResult,
      { id: string; mode?: 'push' | 'link'; verify?: boolean }
    >({
      query: ({ id, mode = 'push', verify }) => ({
        url: `/employees/${encodeURIComponent(id)}/sync-device`,
        method: 'POST',
        params: mode === 'link' && verify !== undefined ? { mode, verify } : { mode },
      }),
      transformResponse: (response: BackendEmployeeWithSync) => normaliseEmployeeMutation(response),
      invalidatesTags: (_result, _error, { id }) => [{ type: 'Employee', id }, LIST_TAG],
    }),

    /** GET /dashboard/summary (employees:read), enveloped. */
    getEmployeeSummary: build.query<EmployeeSummary, void>({
      query: () => '/dashboard/summary',
      transformResponse: (response: ApiResponse<EmployeeSummary>) => unwrapData(response),
      providesTags: [SUMMARY_TAG],
    }),

    getEmployeeSheetColumns: build.query<
      EmployeeSheetColumnsResult,
      { refresh?: boolean } | void
    >({
      query: (args) => ({
        url: '/employees/import-sheet/columns',
        params: args?.refresh ? { refresh: 'true' } : undefined,
      }),
      transformResponse: (response: ApiResponse<EmployeeSheetColumnsResult>) =>
        unwrapData(response),
    }),

    getEmployeeSheetRowCandidates: build.query<
      EmployeeSheetCandidatesResult,
      { employeeId: string; refresh?: boolean; sheetRowNumber?: number }
    >({
      query: ({ employeeId, refresh, sheetRowNumber }) => ({
        url: `/employees/${encodeURIComponent(employeeId)}/import-sheet/candidates`,
        params: {
          ...(refresh ? { refresh: 'true' } : {}),
          ...(sheetRowNumber ? { sheetRowNumber } : {}),
        },
      }),
      transformResponse: (response: ApiResponse<EmployeeSheetCandidatesResult>) =>
        unwrapData(response),
    }),

    importEmployeeSheet: build.mutation<
      EmployeeRecord,
      { id: string; body: ImportEmployeeSheetBody }
    >({
      query: ({ id, body }) => ({
        url: `/employees/${encodeURIComponent(id)}/import-sheet`,
        method: 'POST',
        body,
      }),
      transformResponse: (response: unknown) =>
        mapEmployee(coerceBackendEmployee(response), env.apiBaseUrl),
      invalidatesTags: (_result, _error, arg) => [{ type: 'Employee', id: arg.id }],
    }),

    removeEmployeeSheetImportFields: build.mutation<
      EmployeeRecord,
      { id: string; body: RemoveEmployeeSheetImportFieldsBody }
    >({
      query: ({ id, body }) => ({
        url: `/employees/${encodeURIComponent(id)}/import-sheet/fields`,
        method: 'PATCH',
        body,
      }),
      transformResponse: (response: unknown) =>
        mapEmployee(coerceBackendEmployee(response), env.apiBaseUrl),
      invalidatesTags: (_result, _error, arg) => [{ type: 'Employee', id: arg.id }],
    }),
  }),
})

export const {
  useListEmployeesQuery,
  useSearchEmployeesQuery,
  useGetEmployeeQuery,
  useGetMyEmployeeProfileQuery,
  useCreateEmployeeMutation,
  useUpdateEmployeeMutation,
  useUpdateMyEmployeeProfileMutation,
  useUploadEmployeeDocumentMutation,
  useDeleteEmployeeMutation,
  useSyncEmployeeDeviceMutation,
  useGetEmployeeSummaryQuery,
  useGetEmployeeSheetColumnsQuery,
  useGetEmployeeSheetRowCandidatesQuery,
  useImportEmployeeSheetMutation,
  useRemoveEmployeeSheetImportFieldsMutation,
} = employeesApi

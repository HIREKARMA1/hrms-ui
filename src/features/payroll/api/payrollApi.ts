/**
 * RTK Query: payroll structures, runs, payslips, variable pay, settlements, dashboard.
 */
import type { RootState } from '@/app/store'
import { env } from '@/config/env'
import { baseApi } from '@/services/api/baseApi'
import { unwrapData, type ApiResponse } from '@/services/api/types'

import type {
  SalaryCalcRule,
  SalaryLineType,
  SalarySlab,
  SalaryVersionStatus,
  StructureTotals,
} from '../types/salaryStructure'

const PAYROLL_TAG = { type: 'Payroll' as const, id: 'LIST' }
const STRUCTURES_TAG = { type: 'Payroll' as const, id: 'STRUCTURES' }
const RUNS_TAG = { type: 'Payroll' as const, id: 'RUNS' }
const PAYSLIPS_TAG = { type: 'Payroll' as const, id: 'PAYSLIPS' }
const DASHBOARD_TAG = { type: 'Payroll' as const, id: 'DASHBOARD' }

export type SalaryComponentDto = {
  id: string
  code: string
  name: string
  type: SalaryLineType
  calcMode: SalaryCalcRule
  percentOfCode: string | null
  defaultPercent: string | number | null
  slabs: SalarySlab[] | null
  isTaxable: boolean
  isPfWage: boolean
  isEsiWage: boolean
  sortOrder: number
  isActive: boolean
  isSystem?: boolean
}

export type SalaryComponentBody = {
  code: string
  name: string
  type: SalaryLineType
  calcMode: SalaryCalcRule
  percentOfCode?: string | null
  defaultPercent?: number | null
  slabs?: SalarySlab[] | null
  isTaxable?: boolean
  isPfWage?: boolean
  isEsiWage?: boolean
  sortOrder?: number
  isActive?: boolean
}

export type StructureLineDto = {
  id: string
  componentId: string
  code: string
  name: string
  type: SalaryLineType
  calcMode: SalaryCalcRule
  percentOfCode: string | null
  percent: number | null
  amount: number
  monthly: number
  slabs: SalarySlab[] | null
}

/** One salary version (GET /payroll/structures, /structures/:id, /versions). */
export type StructureVersionDto = {
  id: string
  employeeId: string
  employee?: { id: string; employeeCode: string; firstName: string; lastName: string } | null
  effectiveFrom: string
  monthlyCtc: number
  reason: string | null
  notes: string | null
  createdByName: string | null
  createdAt: string
  pfApplicable: boolean
  esiApplicable: boolean
  ptApplicable: boolean
  defaultPayCycleDay: number | null
  isActive: boolean
  status: SalaryVersionStatus
  lines: StructureLineDto[]
  totals: StructureTotals
  versionCount?: number
  nextRevision?: { id: string; effectiveFrom: string; monthlyCtc: number } | null
  change?: { amount: number; percent: number | null } | null
}

export type StructureSaveBody = {
  effectiveFrom: string
  monthlyCtc?: number | null
  pfApplicable: boolean
  esiApplicable: boolean
  ptApplicable: boolean
  defaultPayCycleDay?: 10 | 20 | null
  notes?: string | null
  reason?: string | null
  lines: Array<{
    componentId: string
    calcMode?: SalaryCalcRule | null
    amount: number
    percent?: number | null
  }>
}

export type BulkReviseBody = {
  employeeIds: string[]
  incrementPercent: number
  effectiveFrom: string
  reason: string
  note?: string | null
}

export type PayrollDashboardDto = {
  nextCycle: { year: number; month: number; cycleDay: number; date: string }
  counts: {
    missingStructures: number
    salaryPending: number
    salarySent: number
    epfPendingAfterSalarySent: number
    esiPendingAfterSalarySent: number
    variablePendingApproval: number
  }
  run: { id: string; status: string } | null
  pendingEpfItems: Array<{
    id: string
    employee: { id: string; employeeCode: string; firstName: string; lastName: string }
  }>
  pendingEsiItems: Array<{
    id: string
    employee: { id: string; employeeCode: string; firstName: string; lastName: string }
  }>
}

export const payrollApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listSalaryComponents: build.query<{ items: SalaryComponentDto[] }, { activeOnly?: boolean } | void>({
      query: (arg) => ({
        url: '/payroll/components',
        params: arg?.activeOnly ? { activeOnly: true } : undefined,
      }),
      transformResponse: (response: ApiResponse<{ items: SalaryComponentDto[] }>) =>
        unwrapData(response),
      providesTags: [STRUCTURES_TAG],
    }),
    listSalaryStructures: build.query<{ items: unknown[] }, { employeeId?: string } | void>({
      query: (arg) => ({
        url: '/payroll/structures',
        params: arg?.employeeId ? { employeeId: arg.employeeId } : undefined,
      }),
      transformResponse: (response: ApiResponse<{ items: unknown[] }>) => unwrapData(response),
      providesTags: [STRUCTURES_TAG],
    }),
    getSalaryStructure: build.query<Record<string, unknown>, string>({
      query: (id) => `/payroll/structures/${encodeURIComponent(id)}`,
      transformResponse: (response: ApiResponse<Record<string, unknown>>) => unwrapData(response),
      providesTags: (_r, _e, id) => [{ type: 'Payroll', id: `STRUCTURE_${id}` }],
    }),
    upsertSalaryStructure: build.mutation<unknown, Record<string, unknown>>({
      query: (body) => ({ url: '/payroll/structures', method: 'POST', body }),
      transformResponse: (response: ApiResponse<unknown>) => unwrapData(response),
      invalidatesTags: [STRUCTURES_TAG, DASHBOARD_TAG],
    }),
    /** POST /payroll/structures — saves a new version; older versions are kept. */
    createSalaryVersion: build.mutation<StructureVersionDto, StructureSaveBody & { employeeId: string }>({
      query: (body) => ({ url: '/payroll/structures', method: 'POST', body }),
      transformResponse: (response: ApiResponse<StructureVersionDto>) => unwrapData(response),
      invalidatesTags: [STRUCTURES_TAG, DASHBOARD_TAG],
    }),
    /** PATCH /payroll/structures/:id — correct a version payroll has not used yet. */
    updateSalaryVersion: build.mutation<StructureVersionDto, { id: string; body: StructureSaveBody }>({
      query: ({ id, body }) => ({
        url: `/payroll/structures/${encodeURIComponent(id)}`,
        method: 'PATCH',
        body,
      }),
      transformResponse: (response: ApiResponse<StructureVersionDto>) => unwrapData(response),
      invalidatesTags: [STRUCTURES_TAG, DASHBOARD_TAG],
    }),
    listSalaryVersions: build.query<{ items: StructureVersionDto[] }, string>({
      query: (employeeId) =>
        `/payroll/structures/employee/${encodeURIComponent(employeeId)}/versions`,
      transformResponse: (response: ApiResponse<{ items: StructureVersionDto[] }>) =>
        unwrapData(response),
      providesTags: [STRUCTURES_TAG],
    }),
    bulkReviseSalaries: build.mutation<
      { revised: string[]; skipped: Array<{ employeeId: string; reason: string }> },
      BulkReviseBody
    >({
      query: (body) => ({ url: '/payroll/structures/bulk-revise', method: 'POST', body }),
      transformResponse: (
        response: ApiResponse<{
          revised: string[]
          skipped: Array<{ employeeId: string; reason: string }>
        }>,
      ) => unwrapData(response),
      invalidatesTags: [STRUCTURES_TAG, DASHBOARD_TAG],
    }),
    createSalaryComponent: build.mutation<SalaryComponentDto, SalaryComponentBody>({
      query: (body) => ({ url: '/payroll/components', method: 'POST', body }),
      transformResponse: (response: ApiResponse<SalaryComponentDto>) => unwrapData(response),
      invalidatesTags: [STRUCTURES_TAG],
    }),
    updateSalaryComponent: build.mutation<
      SalaryComponentDto,
      { id: string; body: Partial<Omit<SalaryComponentBody, 'code'>> }
    >({
      query: ({ id, body }) => ({
        url: `/payroll/components/${encodeURIComponent(id)}`,
        method: 'PATCH',
        body,
      }),
      transformResponse: (response: ApiResponse<SalaryComponentDto>) => unwrapData(response),
      invalidatesTags: [STRUCTURES_TAG],
    }),
    listPayrollVariable: build.query<{ items: unknown[] }, Record<string, string | number> | void>({
      query: (arg) => ({ url: '/payroll/variable', params: arg ?? undefined }),
      transformResponse: (response: ApiResponse<{ items: unknown[] }>) => unwrapData(response),
      providesTags: [PAYROLL_TAG],
    }),
    createPayrollVariable: build.mutation<unknown, Record<string, unknown>>({
      query: (body) => ({ url: '/payroll/variable', method: 'POST', body }),
      transformResponse: (response: ApiResponse<unknown>) => unwrapData(response),
      invalidatesTags: [PAYROLL_TAG, DASHBOARD_TAG],
    }),
    reviewPayrollVariable: build.mutation<unknown, { id: string; status: 'APPROVED' | 'REJECTED' }>({
      query: ({ id, status }) => ({
        url: `/payroll/variable/${encodeURIComponent(id)}/review`,
        method: 'POST',
        body: { status },
      }),
      transformResponse: (response: ApiResponse<unknown>) => unwrapData(response),
      invalidatesTags: [PAYROLL_TAG, DASHBOARD_TAG],
    }),
    listPayrollRuns: build.query<{ items: unknown[] }, void>({
      query: () => '/payroll/runs',
      transformResponse: (response: ApiResponse<{ items: unknown[] }>) => unwrapData(response),
      providesTags: [RUNS_TAG],
    }),
    createPayrollRun: build.mutation<
      unknown,
      { year: number; month: number; cycleDay: 10 | 20; notes?: string }
    >({
      query: (body) => ({ url: '/payroll/runs', method: 'POST', body }),
      transformResponse: (response: ApiResponse<unknown>) => unwrapData(response),
      invalidatesTags: [RUNS_TAG, DASHBOARD_TAG],
    }),
    previewPayrollEligible: build.query<unknown, string>({
      query: (id) => `/payroll/runs/${encodeURIComponent(id)}/eligible`,
      transformResponse: (response: ApiResponse<unknown>) => unwrapData(response),
    }),
    calculatePayrollRun: build.mutation<unknown, { id: string; body?: Record<string, unknown> }>({
      query: ({ id, body }) => ({
        url: `/payroll/runs/${encodeURIComponent(id)}/calculate`,
        method: 'POST',
        body: body ?? {},
      }),
      transformResponse: (response: ApiResponse<unknown>) => unwrapData(response),
      invalidatesTags: [RUNS_TAG, PAYSLIPS_TAG, DASHBOARD_TAG],
    }),
    lockPayrollRun: build.mutation<unknown, string>({
      query: (id) => ({
        url: `/payroll/runs/${encodeURIComponent(id)}/lock`,
        method: 'POST',
      }),
      transformResponse: (response: ApiResponse<unknown>) => unwrapData(response),
      invalidatesTags: [RUNS_TAG, PAYSLIPS_TAG],
    }),
    markPayrollSalarySent: build.mutation<unknown, { id: string; payslipIds: string[] }>({
      query: ({ id, payslipIds }) => ({
        url: `/payroll/runs/${encodeURIComponent(id)}/mark-salary-sent`,
        method: 'POST',
        body: { payslipIds },
      }),
      transformResponse: (response: ApiResponse<unknown>) => unwrapData(response),
      invalidatesTags: [RUNS_TAG, PAYSLIPS_TAG, DASHBOARD_TAG],
    }),
    listPayslips: build.query<{ items: unknown[]; pagination: unknown }, Record<string, string | number> | void>({
      query: (arg) => ({ url: '/payroll/payslips', params: arg ?? undefined }),
      transformResponse: (response: ApiResponse<{ items: unknown[]; pagination: unknown }>) =>
        unwrapData(response),
      providesTags: [PAYSLIPS_TAG],
    }),
    listMyPayslips: build.query<{ items: unknown[] }, void>({
      query: () => '/payroll/payslips/me',
      transformResponse: (response: ApiResponse<{ items: unknown[] }>) => unwrapData(response),
      providesTags: [PAYSLIPS_TAG],
    }),
    getPayslip: build.query<Record<string, unknown>, string>({
      query: (id) => `/payroll/payslips/${encodeURIComponent(id)}`,
      transformResponse: (response: ApiResponse<Record<string, unknown>>) => unwrapData(response),
      providesTags: (_r, _e, id) => [{ type: 'Payroll', id: `PAYSLIP_${id}` }],
    }),
    generateEmployeePayslip: build.mutation<
      Record<string, unknown>,
      {
        employeeId: string
        year: number
        month: number
        cycleDay?: 10 | 20
        lopDays?: number
        workingDays?: number
        overtimeAmount?: number
        otherEarning?: number
        otherDeduction?: number
        markSalarySent?: boolean
        markEpfSent?: boolean
        markEsiSent?: boolean
        notes?: string | null
      }
    >({
      query: (body) => ({ url: '/payroll/payslips/generate', method: 'POST', body }),
      transformResponse: (response: ApiResponse<Record<string, unknown>>) => unwrapData(response),
      invalidatesTags: [PAYSLIPS_TAG, RUNS_TAG, DASHBOARD_TAG, STRUCTURES_TAG],
    }),
    updatePayslipStatus: build.mutation<
      unknown,
      {
        id: string
        salaryPaymentStatus?: 'PENDING' | 'SENT'
        epfStatus?: 'PENDING' | 'SENT' | 'SETTLED' | 'NOT_APPLICABLE'
        esiStatus?: 'PENDING' | 'SENT' | 'SETTLED' | 'NOT_APPLICABLE'
      }
    >({
      query: ({ id, ...body }) => ({
        url: `/payroll/payslips/${encodeURIComponent(id)}/status`,
        method: 'PATCH',
        body,
      }),
      transformResponse: (response: ApiResponse<unknown>) => unwrapData(response),
      invalidatesTags: [PAYSLIPS_TAG, DASHBOARD_TAG],
    }),
    bulkUpdatePayslipStatus: build.mutation<unknown, Record<string, unknown>>({
      query: (body) => ({
        url: '/payroll/payslips/status/bulk',
        method: 'POST',
        body,
      }),
      transformResponse: (response: ApiResponse<unknown>) => unwrapData(response),
      invalidatesTags: [PAYSLIPS_TAG, DASHBOARD_TAG],
    }),
    listFinalSettlements: build.query<{ items: unknown[] }, void>({
      query: () => '/payroll/settlements',
      transformResponse: (response: ApiResponse<{ items: unknown[] }>) => unwrapData(response),
      providesTags: [PAYROLL_TAG],
    }),
    createFinalSettlement: build.mutation<unknown, Record<string, unknown>>({
      query: (body) => ({ url: '/payroll/settlements', method: 'POST', body }),
      transformResponse: (response: ApiResponse<unknown>) => unwrapData(response),
      invalidatesTags: [PAYROLL_TAG],
    }),
    lockFinalSettlement: build.mutation<unknown, string>({
      query: (id) => ({
        url: `/payroll/settlements/${encodeURIComponent(id)}/lock`,
        method: 'POST',
      }),
      transformResponse: (response: ApiResponse<unknown>) => unwrapData(response),
      invalidatesTags: [PAYROLL_TAG],
    }),
    downloadPayslipPdf: build.mutation<{ blob: Blob; fileName: string }, string>({
      queryFn: async (id, { getState }) => {
        const token = (getState() as RootState).auth.accessToken
        if (!token) return { error: { status: 401, data: 'Not signed in' } }
        try {
          const response = await fetch(
            `${env.apiBaseUrl}/payroll/payslips/${encodeURIComponent(id)}/pdf`,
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
              fileName: match?.[1] ?? `payslip-${id}.pdf`,
            },
          }
        } catch (cause) {
          return { error: { status: 'FETCH_ERROR', error: String(cause) } }
        }
      },
    }),
    getPayrollDashboard: build.query<PayrollDashboardDto, { year?: number; month?: number; cycleDay?: number } | void>({
      query: (arg) => ({ url: '/payroll/dashboard', params: arg ?? undefined }),
      transformResponse: (response: ApiResponse<PayrollDashboardDto>) => unwrapData(response),
      providesTags: [DASHBOARD_TAG],
    }),
  }),
})

export const {
  useListSalaryComponentsQuery,
  useListSalaryStructuresQuery,
  useGetSalaryStructureQuery,
  useLazyGetSalaryStructureQuery,
  useUpsertSalaryStructureMutation,
  useCreateSalaryVersionMutation,
  useUpdateSalaryVersionMutation,
  useListSalaryVersionsQuery,
  useBulkReviseSalariesMutation,
  useCreateSalaryComponentMutation,
  useUpdateSalaryComponentMutation,
  useListPayrollVariableQuery,
  useCreatePayrollVariableMutation,
  useReviewPayrollVariableMutation,
  useListPayrollRunsQuery,
  useCreatePayrollRunMutation,
  useLazyPreviewPayrollEligibleQuery,
  useCalculatePayrollRunMutation,
  useLockPayrollRunMutation,
  useMarkPayrollSalarySentMutation,
  useListPayslipsQuery,
  useLazyListPayslipsQuery,
  useListMyPayslipsQuery,
  useGetPayslipQuery,
  useGenerateEmployeePayslipMutation,
  useUpdatePayslipStatusMutation,
  useBulkUpdatePayslipStatusMutation,
  useListFinalSettlementsQuery,
  useCreateFinalSettlementMutation,
  useLockFinalSettlementMutation,
  useDownloadPayslipPdfMutation,
  useGetPayrollDashboardQuery,
} = payrollApi

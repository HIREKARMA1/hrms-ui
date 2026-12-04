/**

 * RTK Query: payroll API slice.

 * Strict Swagger: PAYROLL_API_SWAGGER_BLOCKED — no endpoints registered (see payrollApi.live.ts to restore).

 */

import { baseApi } from '@/services/api/baseApi'



export type SalaryComponentDto = {

  id: string

  code: string

  name: string

  type: 'EARNING' | 'DEDUCTION' | 'EMPLOYER'

  calcMode: 'FIXED' | 'PERCENT_OF'

  percentOfCode: string | null

  defaultPercent: string | number | null

  isTaxable: boolean

  isPfWage: boolean

  isEsiWage: boolean

  sortOrder: number

  isActive: boolean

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



/** Register live endpoints from payrollApi.live.ts when Swagger documents /payroll paths. */

export const payrollApi = baseApi.injectEndpoints({

  endpoints: () => ({}),

  overrideExisting: true,

})



export {

  useListSalaryComponentsQuery,

  useListSalaryStructuresQuery,

  useGetSalaryStructureQuery,

  useLazyGetSalaryStructureQuery,

  useUpsertSalaryStructureMutation,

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

  useListMyPayslipsQuery,

  useGetPayslipQuery,

  useUpdatePayslipStatusMutation,

  useBulkUpdatePayslipStatusMutation,

  useListFinalSettlementsQuery,

  useCreateFinalSettlementMutation,

  useLockFinalSettlementMutation,

  useDownloadPayslipPdfMutation,

  useGetPayrollDashboardQuery,

} from './payrollApiStubHooks'



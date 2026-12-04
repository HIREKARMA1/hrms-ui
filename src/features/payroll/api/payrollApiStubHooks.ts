/**

 * No-op RTK-shaped hooks while PAYROLL_API_SWAGGER_BLOCKED (no injectEndpoints).

 */



import { PAYROLL_API_SWAGGER_PENDING } from '../constants/payrollSwaggerPending'



import type { PayrollDashboardDto } from './payrollApi'



type QueryStub<T> = {

  data: T | undefined

  error: undefined

  isLoading: false

  isFetching: false

  isError: false

  isSuccess: boolean

  refetch: () => Promise<{ data: T | undefined }>

}



type MutationResult = {
  unwrap: () => Promise<unknown>
}



type MutationTrigger = (arg?: unknown) => MutationResult



type MutationStub = [MutationTrigger, { isLoading: false }]



function queryStub<T>(data?: T): QueryStub<T> {

  return {

    data,

    error: undefined,

    isLoading: false,

    isFetching: false,

    isError: false,

    isSuccess: data !== undefined,

    refetch: async () => ({ data }),

  }

}



function mutationStub(): MutationStub {

  const trigger: MutationTrigger = () => ({

    unwrap: async () => {

      throw new Error(PAYROLL_API_SWAGGER_PENDING)

    },

  })

  return [trigger, { isLoading: false }]

}



export function useListSalaryComponentsQuery(_arg?: unknown, _options?: { skip?: boolean }) {

  return queryStub({ items: [] })

}



export function useListSalaryStructuresQuery(_arg?: unknown, _options?: { skip?: boolean }) {

  return queryStub({ items: [] as unknown[] })

}



export function useGetSalaryStructureQuery(_id: string, _options?: { skip?: boolean }) {

  return queryStub<Record<string, unknown>>(undefined)

}



export function useLazyGetSalaryStructureQuery(): [

  (id: string) => void,

  QueryStub<Record<string, unknown>>,

  { lastArg: unknown },

] {

  return [() => {}, queryStub<Record<string, unknown>>(undefined), { lastArg: undefined }]

}



export function useUpsertSalaryStructureMutation() {

  return mutationStub()

}



export function useListPayrollVariableQuery(_arg?: unknown, _options?: { skip?: boolean }) {

  return queryStub({ items: [] as unknown[] })

}



export function useCreatePayrollVariableMutation() {

  return mutationStub()

}



export function useReviewPayrollVariableMutation() {

  return mutationStub()

}



export function useListPayrollRunsQuery(_arg?: void, _options?: { skip?: boolean }) {

  return queryStub({ items: [] as unknown[] })

}



export function useCreatePayrollRunMutation() {

  return mutationStub()

}



export function useLazyPreviewPayrollEligibleQuery(): [

  (id: string) => MutationResult,

  QueryStub<unknown>,

  { lastArg: unknown },

] {

  const trigger: MutationTrigger = () => ({

    unwrap: async () => {

      throw new Error(PAYROLL_API_SWAGGER_PENDING)

    },

  })

  return [trigger, queryStub(undefined), { lastArg: undefined }]

}



export function useCalculatePayrollRunMutation() {

  return mutationStub()

}



export function useLockPayrollRunMutation() {

  return mutationStub()

}



export function useMarkPayrollSalarySentMutation() {

  return mutationStub()

}



export function useListPayslipsQuery(_arg?: unknown, _options?: { skip?: boolean }) {

  return queryStub({ items: [] as unknown[], pagination: {} })

}



export function useListMyPayslipsQuery(_arg?: void, _options?: { skip?: boolean }) {

  return queryStub({ items: [] as unknown[] })

}



export function useGetPayslipQuery(_id: string, _options?: { skip?: boolean }) {

  return queryStub<Record<string, unknown>>(undefined)

}



export function useUpdatePayslipStatusMutation() {

  return mutationStub()

}



export function useBulkUpdatePayslipStatusMutation() {

  return mutationStub()

}



export function useListFinalSettlementsQuery(_arg?: void, _options?: { skip?: boolean }) {

  return queryStub({ items: [] as unknown[] })

}



export function useCreateFinalSettlementMutation() {

  return mutationStub()

}



export function useLockFinalSettlementMutation() {

  return mutationStub()

}



export type PayslipPdfDownload = { blob: Blob; fileName: string }

export function useDownloadPayslipPdfMutation(): [
  (arg?: unknown) => { unwrap: () => Promise<PayslipPdfDownload> },
  { isLoading: false },
] {
  const trigger = () => ({
    unwrap: async (): Promise<PayslipPdfDownload> => {
      throw new Error(PAYROLL_API_SWAGGER_PENDING)
    },
  })
  return [trigger, { isLoading: false }]
}



export function useGetPayrollDashboardQuery(_arg?: unknown, _options?: { skip?: boolean }) {

  return queryStub<PayrollDashboardDto | undefined>(undefined)

}



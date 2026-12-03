/**
 * Dispatch payroll RTK initiators while endpoints may be unregistered (Swagger blocked).
 */

import { store } from '@/app/store'

import {
  PAYROLL_API_SWAGGER_BLOCKED,
  PAYROLL_API_SWAGGER_PENDING,
} from '../constants/payrollSwaggerPending'
import { payrollEndpoint } from './payrollApiEndpoints'

export type PayrollInitiateResult = {
  data?: {
    items?: unknown[]
    revisions?: unknown[]
    [key: string]: unknown
  }
  error?: unknown
}

export async function awaitPayrollInitiate(
  name: string,
  arg?: unknown,
): Promise<PayrollInitiateResult> {
  if (PAYROLL_API_SWAGGER_BLOCKED) {
    return { error: { status: 'CUSTOM_ERROR', data: name } }
  }
  const result = (await store.dispatch(
    payrollEndpoint(name).initiate(arg) as never,
  )) as PayrollInitiateResult
  return result
}

export async function payrollMutationUnwrap(name: string, arg?: unknown): Promise<unknown> {
  if (PAYROLL_API_SWAGGER_BLOCKED) {
    throw new Error(PAYROLL_API_SWAGGER_PENDING)
  }
  const action = store.dispatch(payrollEndpoint(name).initiate(arg) as never) as {
    unwrap?: () => Promise<unknown>
  }
  if (action && typeof action.unwrap === 'function') {
    return action.unwrap()
  }
  throw new Error(`Payroll mutation unavailable: ${name}`)
}
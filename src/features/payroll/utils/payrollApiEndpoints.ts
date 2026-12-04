/**

 * Escape hatch while payroll injectEndpoints is empty (PAYROLL_API_SWAGGER_BLOCKED).

 */



import type { ThunkAction, UnknownAction } from '@reduxjs/toolkit'



import { PAYROLL_API_SWAGGER_BLOCKED } from '../constants/payrollSwaggerPending'



type Initiator = { initiate: (arg?: unknown) => ThunkAction<unknown, unknown, unknown, UnknownAction> }



export function payrollEndpoint(name: string): Initiator {

  if (PAYROLL_API_SWAGGER_BLOCKED) {

    return {

      initiate: () => (() => Promise.resolve({ error: { status: 'CUSTOM_ERROR', data: name } })) as ThunkAction<

        unknown,

        unknown,

        unknown,

        UnknownAction

      >,

    }

  }

  const endpoints = (

    globalThis as unknown as { __payrollLiveEndpoints?: Record<string, Initiator> }

  ).__payrollLiveEndpoints

  const endpoint = endpoints?.[name]

  if (!endpoint) {

    throw new Error(`Payroll endpoint not registered: ${name}`)

  }

  return endpoint

}



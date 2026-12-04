import { PAYMENT_STATUSES } from '../constants/paymentStatuses'
import type { PaymentStatus } from '../types/payroll'

import { payrollPathForTab } from './payrollSectionRoutes'

export const PAYROLL_STATUS_QUERY_KEY = 'status'

export function parsePayrollStatusParam(raw: string | null): PaymentStatus | null {
  if (!raw?.trim()) return null
  let decoded = raw
  try {
    decoded = decodeURIComponent(raw)
  } catch {
    decoded = raw
  }
  return PAYMENT_STATUSES.includes(decoded as PaymentStatus) ? (decoded as PaymentStatus) : null
}

export function payrollPaymentStatusStatPath(base: string, status: PaymentStatus): string {
  const path = payrollPathForTab('Employee Payroll', base)
  return `${path}?${PAYROLL_STATUS_QUERY_KEY}=${encodeURIComponent(status)}`
}
/**
 * Legacy /leave and /payroll URLs: signed-in org roles use prefixed workspaces (no demo store).
 */

import { Navigate, useParams } from 'react-router-dom'

import { useAppSelector } from '@/app/store/hooks'
import { selectAccessToken, selectCurrentUser } from '@/features/auth/store/authSlice'
import { LeavePage } from '@/features/leave/pages/LeavePage'
import { PayrollPage } from '@/features/payroll/pages/PayrollPage'

import { orgAdminRoutePrefix } from '../utils/orgAdminRoutePrefix'

type Module = 'leave' | 'payroll'

type LegacySignedInModuleRedirectProps = {
  module: Module
}

export function LegacySignedInModuleRedirect({ module }: LegacySignedInModuleRedirectProps) {
  const token = useAppSelector(selectAccessToken)
  const user = useAppSelector(selectCurrentUser)
  const { section } = useParams<{ section?: string }>()
  const prefix = orgAdminRoutePrefix(user)

  if (token && prefix) {
    const tail = section ? `/${encodeURIComponent(section)}` : ''
    return <Navigate to={`/${prefix}/${module}${tail}`} replace />
  }

  if (token && user?.roles.includes('EMPLOYEE')) {
    const employeeBase = module === 'leave' ? '/employee/leave' : '/employee/payslips'
    const tail = section ? `/${encodeURIComponent(section)}` : ''
    return <Navigate to={`${employeeBase}${tail}`} replace />
  }

  if (module === 'leave') return <LeavePage />
  return <PayrollPage />
}
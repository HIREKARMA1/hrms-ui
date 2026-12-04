/**
 * Syncs payroll section with URL path and role-allowed tabs.
 */

import { useCallback, useEffect } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'

import {
  isSuperAdminExperience,
  type UserRole,
} from '@/features/leave/constants/userRoles'
import { adminWorkspaceFromPath } from '@/features/rbac/utils/adminWorkspaceFromPath'

import type { PayrollPageTabId } from './usePayrollPageTabs'
import { payrollBaseFromPathname } from '../utils/payrollModuleBasePath'
import {
  payrollNonHrOverviewRedirect,
  payrollPathForTab,
  payrollTabFromSection,
} from '../utils/payrollSectionRoutes'
import { isPayrollSettingsPath } from '../utils/isPayrollSettingsPath'

export function usePayrollRoute(role: UserRole) {
  const navigate = useNavigate()
  const location = useLocation()
  const { section } = useParams<{ section?: string }>()
  const activeTab = payrollTabFromSection(section, location.pathname, role)
  const payrollBase = payrollBaseFromPathname(location.pathname)

  useEffect(() => {
    if (isPayrollSettingsPath(location.pathname)) {
      const onSuperAdminPayroll = adminWorkspaceFromPath(location.pathname) === '/superadmin'
      const mayOpenSettings = onSuperAdminPayroll && isSuperAdminExperience(role)
      if (!mayOpenSettings) {
        navigate(payrollPathForTab('Overview', payrollBase), { replace: true })
        return
      }
    }
    const nonHr = payrollNonHrOverviewRedirect(role, location.pathname)
    if (nonHr) {
      navigate(nonHr, { replace: true })
      return
    }
    const expected = payrollPathForTab(activeTab, payrollBase)
    if (location.pathname !== expected) {
      navigate(`${expected}${location.search}`, { replace: true })
    }
  }, [activeTab, location.pathname, location.search, navigate, payrollBase, role])

  const goToTab = useCallback(
    (tab: PayrollPageTabId) => {
      const target = payrollPathForTab(tab, payrollBaseFromPathname(location.pathname))
      navigate(target)
    },
    [location.pathname, navigate],
  )

  return { activeTab, goToTab }
}

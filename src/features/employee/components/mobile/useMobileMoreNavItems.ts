import { useMemo } from 'react'

import { getRoleUiConfig } from '@/features/rbac/config/roleNavigation'
import { useRbacSession } from '@/features/rbac/hooks/useRbacSession'
import type { RoleNavItem } from '@/features/rbac/types/roles'
import { filterNavigation } from '@/features/rbac/utils/filterNavigation'

/** Bottom-nav destinations — keep out of More to avoid duplicates. */
const EMPLOYEE_BOTTOM_EXACT = new Set([
  '/employee/dashboard',
  '/employee/leave',
  '/employee/payslips',
  '/employee/leads',
])

const ADMIN_BOTTOM_SEGMENTS = ['dashboard', 'employees', 'attendance', 'leave'] as const

function isAdminBottomNavItem(item: RoleNavItem, prefix: string): boolean {
  return ADMIN_BOTTOM_SEGMENTS.some(
    (segment) => item.path === `${prefix}/${segment}` || item.path === `${prefix}/${segment}/`,
  )
}

export function useMobileMoreNavItems(): RoleNavItem[] {
  const { roleCode, session } = useRbacSession()

  return useMemo(() => {
    const config = getRoleUiConfig(roleCode)
    const visible = filterNavigation(config.navigation, roleCode, session.permissions)
    const prefix = config.routePrefix

    if (roleCode === 'EMPLOYEE') {
      return visible.filter((item) => {
        if (EMPLOYEE_BOTTOM_EXACT.has(item.path)) return false
        if (item.path.startsWith('/employee/leads')) return false
        if (item.path.startsWith('/employee/leave')) return false
        if (item.path.startsWith('/employee/payslips') || item.path.startsWith('/employee/payroll')) {
          return false
        }
        return item.path !== '/employee/dashboard'
      })
    }

    return visible.filter((item) => {
      if (item.path === `${prefix}/dashboard`) return false
      return !isAdminBottomNavItem(item, prefix)
    })
  }, [roleCode, session.permissions])
}

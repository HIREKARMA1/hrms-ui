import type { AuthUser } from '@/features/auth/types/auth.types'

/** Workspace prefix for signed-in org admin leave/payroll redirects from legacy URLs. */
export function orgAdminRoutePrefix(user: AuthUser | null): 'superadmin' | 'hradmin' | 'manager' | null {
  if (!user) return null
  if (user.roles.includes('SUPER_ADMIN')) return 'superadmin'
  if (user.roles.includes('HR_ADMIN')) return 'hradmin'
  if (user.roles.includes('MANAGER')) return 'manager'
  return null
}
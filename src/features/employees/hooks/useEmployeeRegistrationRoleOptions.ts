import { useMemo } from 'react'

import { useListRolesQuery } from '@/features/roles/api/rolesApi'
import { useOptionalFeatureAccess } from '@/features/rbac/hooks/useFeatureAccess'

import type { BackendUserRole } from '../api/employeeApi.types'

const SWAGGER_ROLES: BackendUserRole[] = ['EMPLOYEE', 'MANAGER', 'HR_ADMIN', 'SUPER_ADMIN']

const FALLBACK_LABELS: Record<BackendUserRole, string> = {
  EMPLOYEE: 'Employee',
  MANAGER: 'Manager',
  HR_ADMIN: 'HR Admin',
  SUPER_ADMIN: 'Super Admin',
}

/**
 * Login role options for POST /employees `role` (Swagger enum).
 * Uses GET /roles names when codes match; otherwise sensible defaults.
 */
export function useEmployeeRegistrationRoleOptions() {
  const { canAccess } = useOptionalFeatureAccess()
  const rolesQuery = useListRolesQuery(
    { page: 1, limit: 100, isActive: true },
    { skip: !canAccess('module.roles') },
  )

  return useMemo(() => {
    const byCode = new Map<string, string>()
    for (const role of rolesQuery.data?.items ?? []) {
      const code = role.code?.trim().toUpperCase()
      if (!code || !SWAGGER_ROLES.includes(code as BackendUserRole)) continue
      byCode.set(code, role.name?.trim() || FALLBACK_LABELS[code as BackendUserRole])
    }
    return SWAGGER_ROLES.map((value) => ({
      value,
      label: byCode.get(value) ?? FALLBACK_LABELS[value],
    }))
  }, [rolesQuery.data?.items])
}
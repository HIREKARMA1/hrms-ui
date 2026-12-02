/**
 * Account-only profile when employee HR fields are not available from the API.
 */
import { Briefcase, Mail, RefreshCw, UserRound } from 'lucide-react'

import type { AuthUser } from '@/features/auth/types/auth.types'
import { getUserDisplayName, getUserInitials } from '@/features/auth/utils/authUser'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { formatUserDisplayName } from '@/features/users/utils/userDisplayName'
import type { BackendUser } from '@/features/users/api/usersApi.types'
import { cn } from '@/lib/utils'

import { EmployeeNotice } from './EmployeeNotice'

type OwnEmployeeAccountProfileViewProps = {
  authUser: AuthUser | null
  user: BackendUser | null
  userDetailSkipped: boolean
  userLoadFailed: boolean
  employeeProfileIncomplete: boolean
  isRefreshing: boolean
  onRefresh: () => void
  employeeProfileDenied: boolean
}

function formatTimestamp(value: string | null | undefined): string {
  if (!value) return 'Not available'
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return 'Not available'
  return parsed.toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatRoleLabel(code: string | undefined): string {
  if (!code) return '—'
  if (code === 'HR_ADMIN') return 'HR Admin'
  if (code === 'SUPER_ADMIN') return 'Super Admin'
  return code
    .split('_')
    .map((part) => part.charAt(0) + part.slice(1).toLowerCase())
    .join(' ')
}

function profileInitials(authUser: AuthUser | null, user: BackendUser | null): string {
  if (user) {
    const name = formatUserDisplayName(user)
    if (name && name !== '—') {
      const parts = name.trim().split(/\s+/).filter(Boolean)
      if (parts.length >= 2) return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
      if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
    }
  }
  return authUser ? getUserInitials(authUser) : ''
}

function sessionRoleBadges(authUser: AuthUser | null, user: BackendUser | null): string[] {
  if (user?.roles?.length) {
    return user.roles.map((r) => r.name || formatRoleLabel(r.code))
  }
  return (authUser?.roles ?? []).map(formatRoleLabel)
}

export function OwnEmployeeAccountProfileView({
  authUser,
  user,
  employeeProfileIncomplete,
  isRefreshing,
  onRefresh,
  employeeProfileDenied,
}: OwnEmployeeAccountProfileViewProps) {
  const employee = user?.employee
  const hasWorkIdentity = Boolean(
    employee?.employeeCode?.trim() ||
      employee?.firstName?.trim() ||
      employee?.lastName?.trim(),
  )
  const accountEmail = user?.email ?? authUser?.email ?? ''
  const displayName = user && hasWorkIdentity ? formatUserDisplayName(user) : getUserDisplayName({ email: accountEmail })
  const initials = profileInitials(authUser, user) || 'U'
  const linkedEmployee = Boolean(user?.employeeId ?? authUser?.employeeId)
  const isActive = user?.isActive ?? authUser?.isActive ?? false
  const roleLabels = sessionRoleBadges(authUser, user)
  const showHrNotice = employeeProfileDenied || employeeProfileIncomplete

  return (
    <div className="mx-auto flex w-full max-w-[720px] flex-col gap-6">
      {showHrNotice ? (
        <EmployeeNotice tone="warning">
          {employeeProfileDenied
            ? 'Your employee record is not available yet. Contact HR if your code or job details should appear here.'
            : 'Some employee details could not be loaded. Try refresh or contact HR if this persists.'}
        </EmployeeNotice>
      ) : null}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-100 to-teal-50 text-2xl font-semibold text-teal-900 shadow-sm ring-1 ring-teal-200/60">
          {initials || <UserRound className="h-9 w-9 text-teal-700" aria-hidden />}
        </div>
        <div className="min-w-0 flex-1">
          <ProfileHeaderBadges isActive={isActive} linkedEmployee={linkedEmployee} employeeCode={employee?.employeeCode} />
          <h1 className="text-2xl font-bold tracking-tight text-navy">My Profile</h1>
          <p className="mt-1 truncate text-sm text-text-secondary">{displayName}</p>
          {accountEmail ? (
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-text-secondary">
              <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden />
              {accountEmail}
            </p>
          ) : null}
        </div>
        <Button type="button" variant="outline" className="shrink-0 gap-2" disabled={isRefreshing} onClick={onRefresh}>
          <RefreshCw className={cn('h-4 w-4', isRefreshing && 'animate-spin')} />
          Refresh
        </Button>
      </div>

      <Card className="border-border-soft shadow-sm">
        <CardHeader className="border-b border-border-soft bg-slate-50/70 pb-3">
          <CardTitle className="text-base text-navy">Account</CardTitle>
          <CardDescription>Your sign-in and workspace access</CardDescription>
        </CardHeader>
        <CardContent className="divide-y divide-border-soft p-0">
          <ProfileRow label="Email" value={accountEmail || '—'} />
          <ProfileRow label="Status" value={isActive ? 'Active' : 'Inactive'} />
          <ProfileRow label="Workspace" value={formatRoleLabel(user?.role ?? authUser?.role)} />
          <ProfileRow label="Roles" value={roleLabels.length ? roleLabels.join(', ') : '—'} />
          {hasWorkIdentity ? (
            <>
              <ProfileRow label="Employee code" value={employee?.employeeCode ?? '—'} />
              <ProfileRow label="Name on record" value={formatUserDisplayName(user!)} />
            </>
          ) : linkedEmployee ? (
            <ProfileRow label="Employee link" value="Linked — details loading unavailable" />
          ) : (
            <ProfileRow label="Employee link" value="Not linked to an employee record" />
          )}
          {user ? (
            <>
              <ProfileRow label="Last sign-in" value={formatTimestamp(user.lastLoginAt)} />
              <ProfileRow label="Member since" value={formatTimestamp(user.createdAt)} />
            </>
          ) : null}
        </CardContent>
      </Card>
    </div>
  )
}

function ProfileHeaderBadges({
  isActive,
  linkedEmployee,
  employeeCode,
}: {
  isActive: boolean
  linkedEmployee: boolean
  employeeCode?: string | null
}) {
  return (
    <div className="mb-2 flex flex-wrap items-center gap-2">
      <Badge variant={isActive ? 'success' : 'secondary'}>{isActive ? 'Active' : 'Inactive'}</Badge>
      {linkedEmployee ? (
        <Badge variant="secondary" className="gap-1">
          <Briefcase className="h-3 w-3" aria-hidden />
          {employeeCode?.trim() || 'Employee record linked'}
        </Badge>
      ) : (
        <Badge variant="warning">No employee record</Badge>
      )}
    </div>
  )
}

function ProfileRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <span className="text-sm font-medium text-text-secondary">{label}</span>
      <span className="text-sm font-medium text-navy sm:text-right">{value}</span>
    </div>
  )
}
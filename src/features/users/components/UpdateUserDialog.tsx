/**
 * Admin Update User modal: pick a linked employee, then optionally change
 * email, password, and/or assign an additional role (RBAC-gated).
 */
import { Loader2 } from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent } from 'react'

import { useAppDispatch } from '@/app/store/hooks'
import { PasswordInput } from '@/features/auth/components/PasswordInput'
import { useAuthenticatedUser } from '@/features/auth/hooks/useAuthenticatedUser'
import { Feature } from '@/features/rbac/components/Feature'
import { useOptionalFeatureAccess } from '@/features/rbac/hooks/useFeatureAccess'
import { useOptionalRbacSession } from '@/features/rbac/hooks/useRbacSession'
import { userHoldsRole } from '@/features/rbac/utils/userRoles'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { useListRolesQuery } from '@/features/roles/api/rolesApi'
import { getApiErrorMessage } from '@/services/api/errors'

import {
  useAssignUserRolesMutation,
  useGetUserQuery,
  usersApi,
} from '../api/usersApi'
import type { BackendUser, EmployeePunchMode } from '../api/usersApi.types'
import { UserEmployeePicker } from './UserEmployeePicker'
import {
  createSubmitGuard,
  submitUpdateUser,
} from '../utils/updateUser'
import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  type AdminUpdateUserFormErrors,
} from '../utils/userFormValidation'

const KEEP_ROLES = '__keep_roles__'

type UpdateUserDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onUpdated: (user: BackendUser, detail: string) => void
  /** When opening from a table row, pre-load this user. */
  initialUserId?: string | null
}

export function UpdateUserDialog({
  open,
  onOpenChange,
  onUpdated,
  initialUserId = null,
}: UpdateUserDialogProps) {
  const { canAccess } = useOptionalFeatureAccess()
  const { user: actor } = useAuthenticatedUser()
  const rbac = useOptionalRbacSession()
  const canAssign = canAccess('users.assignRoles')
  const canReadRoles = canAccess('module.roles')
  const actorIsSuperAdmin = Boolean(actor && userHoldsRole(actor, 'SUPER_ADMIN'))

  const [guard] = useState(createSubmitGuard)
  const [employeeId, setEmployeeId] = useState<string | null>(null)
  const [employeeLabel, setEmployeeLabel] = useState('')
  const [linkedUserId, setLinkedUserId] = useState<string | null>(null)
  const [newEmail, setNewEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [roleChoice, setRoleChoice] = useState(KEEP_ROLES)
  const [punchMode, setPunchMode] = useState<EmployeePunchMode | null>(null)
  const [errors, setErrors] = useState<AdminUpdateUserFormErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const dispatch = useAppDispatch()
  const [assignRoles] = useAssignUserRolesMutation()

  const userQuery = useGetUserQuery(linkedUserId ?? '', {
    skip: !open || !linkedUserId,
    refetchOnMountOrArgChange: true,
  })

  const rolesQuery = useListRolesQuery(
    { page: 1, limit: 100, isActive: true },
    { skip: !open || !canAssign || !canReadRoles },
  )

  // Ignore RTK leftover cache when no employee/user is selected (avoids stale
  // previous user after close + reopen).
  const user =
    linkedUserId && userQuery.data?.id === linkedUserId ? userQuery.data : undefined

  const assignableRoles = useMemo(() => {
    const items = rolesQuery.data?.items ?? []
    const assignedIds = new Set(user?.roles.map((role) => role.id) ?? [])
    return items
      .filter((role) => {
        if (!role.isActive) return false
        if (assignedIds.has(role.id)) return false
        if (role.code === 'MANAGER') return false
        if (role.code === 'SUPER_ADMIN' && !actorIsSuperAdmin) return false
        return true
      })
      .sort((a, b) => {
        if (a.code === 'EMPLOYEE') return -1
        if (b.code === 'EMPLOYEE') return 1
        return a.code.localeCompare(b.code)
      })
  }, [actorIsSuperAdmin, rolesQuery.data?.items, user?.roles])

  const resetFormFields = () => {
    setNewEmail('')
    setPassword('')
    setConfirmPassword('')
    setRoleChoice(KEEP_ROLES)
    setPunchMode(null)
    setErrors({})
    setFormError(null)
    setBusy(false)
  }

  const reset = () => {
    setEmployeeId(null)
    setEmployeeLabel('')
    setLinkedUserId(null)
    resetFormFields()
  }

  const handleOpenChange = (next: boolean) => {
    if (!next) reset()
    onOpenChange(next)
  }

  // Always start clean when the dialog opens; then optionally seed from a row.
  useEffect(() => {
    if (!open) return
    reset()
    if (initialUserId) {
      setLinkedUserId(initialUserId)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentionally run on open/seed only
  }, [open, initialUserId])

  // When user detail loads (from row or employee pick), sync employee display.
  useEffect(() => {
    if (!open || !linkedUserId || !user) return
    if (user.employee) {
      setEmployeeId(user.employee.id)
      setEmployeeLabel(
        `${user.employee.firstName} ${user.employee.lastName}`.trim() ||
          user.employee.employeeCode,
      )
    }
  }, [open, linkedUserId, user])

  const handleEmployeeSelect = (record: {
    server: {
      id: string
      linkedUserId: string | null
      hasLoginAccount: boolean
    }
    profile: { firstName: string; lastName: string; employeeId: string }
  }) => {
    resetFormFields()
    setEmployeeId(record.server.id)
    setEmployeeLabel(
      `${record.profile.firstName} ${record.profile.lastName}`.trim() ||
        record.profile.employeeId,
    )
    if (!record.server.hasLoginAccount || !record.server.linkedUserId) {
      setLinkedUserId(null)
      setErrors({
        employee: 'This employee does not have a linked user account.',
      })
      return
    }
    setLinkedUserId(record.server.linkedUserId)
    setErrors((prev) => ({ ...prev, employee: undefined }))
  }

  const currentPunchMode: EmployeePunchMode = user?.employee?.punchMode ?? 'OFFICE'
  const effectivePunchMode = punchMode ?? currentPunchMode

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setFormError(null)

    if (!linkedUserId || !user) {
      setErrors({
        employee: 'Select an employee that already has a linked user account.',
      })
      return
    }

    setBusy(true)
    const roleId = roleChoice === KEEP_ROLES ? null : roleChoice
    const outcome = await submitUpdateUser({
      userId: linkedUserId,
      currentEmail: user.email,
      newEmail,
      password,
      confirmPassword,
      roleId,
      punchMode: effectivePunchMode,
      currentPunchMode,
      guard,
      send: {
        update: (arg) =>
          dispatch(
            usersApi.endpoints.updateUser.initiate(arg, {
              // Avoid keeping the password in RTK originalArgs.
              track: false,
            }),
          ),
        assignRoles: (arg) => assignRoles(arg),
      },
    })

    if (outcome.status === 'busy') return
    setBusy(false)

    if (outcome.status === 'invalid') {
      setErrors(outcome.errors)
      return
    }
    if (outcome.status === 'error') {
      setErrors({})
      setFormError(outcome.message)
      if (outcome.updatedUser) {
        onUpdated(outcome.updatedUser, 'Partial update completed.')
      }
      return
    }

    onUpdated(outcome.user, outcome.detail)
    handleOpenChange(false)
  }

  const currentEmail = user?.email ?? ''
  const userLoadError =
    linkedUserId && userQuery.isError
      ? getApiErrorMessage(userQuery.error, 'Could not load the linked user.')
      : null

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Update user</DialogTitle>
          <DialogDescription>
            Select an employee with a linked account, then update email, password, and/or role.
            Leave optional fields blank to keep current values.
          </DialogDescription>
        </DialogHeader>

        <form className="space-y-4" onSubmit={handleSubmit} noValidate>
          <div className="space-y-2">
            <Label>Employee</Label>
            <UserEmployeePicker
              selectedEmployeeId={employeeId}
              selectedLabel={employeeLabel}
              onSelect={handleEmployeeSelect}
              disabled={busy}
              requireLinkedUser
              error={Boolean(errors.employee)}
            />
            {errors.employee ? (
              <p className="text-xs text-red-500">{errors.employee}</p>
            ) : (
              <p className="text-xs text-slate-500">
                Only employees that already have a user account are listed.
              </p>
            )}
          </div>

          {linkedUserId && (userQuery.isLoading || (userQuery.isFetching && !user)) ? (
            <div className="space-y-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : null}

          {userLoadError ? (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600"
            >
              {userLoadError}
            </p>
          ) : null}

          {user ? (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={user.isActive ? 'success' : 'secondary'}>
                  {user.isActive ? 'Active' : 'Inactive'}
                </Badge>
                <Badge variant="outline">{user.role}</Badge>
                {user.roles.map((role) => (
                  <Badge key={role.id} variant="secondary">
                    {role.code}
                  </Badge>
                ))}
              </div>

              <div className="space-y-2">
                <Label htmlFor="update-user-current-email">Current email</Label>
                <Input
                  id="update-user-current-email"
                  type="email"
                  value={currentEmail}
                  readOnly
                  disabled
                  className="bg-slate-50"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="update-user-new-email">New email (optional)</Label>
                <Input
                  id="update-user-new-email"
                  type="email"
                  autoComplete="off"
                  value={newEmail}
                  disabled={busy}
                  onChange={(event) => {
                    setNewEmail(event.target.value)
                    if (errors.newEmail) {
                      setErrors((prev) => ({ ...prev, newEmail: undefined }))
                    }
                  }}
                  aria-invalid={Boolean(errors.newEmail)}
                  placeholder="Leave blank to keep current email"
                />
                {errors.newEmail ? (
                  <p className="text-xs text-red-500">{errors.newEmail}</p>
                ) : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="update-user-password">New password</Label>
                <PasswordInput
                  id="update-user-password"
                  autoComplete="new-password"
                  value={password}
                  maxLength={PASSWORD_MAX_LENGTH}
                  disabled={busy}
                  onChange={(event) => {
                    setPassword(event.target.value)
                    if (errors.password) {
                      setErrors((prev) => ({ ...prev, password: undefined }))
                    }
                  }}
                  error={Boolean(errors.password)}
                />
                {errors.password ? (
                  <p className="text-xs text-red-500">{errors.password}</p>
                ) : (
                  <p className="text-xs text-slate-500">
                    Optional. {PASSWORD_MIN_LENGTH} to {PASSWORD_MAX_LENGTH} characters. Leave blank
                    to keep the current password.
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="update-user-confirm">Confirm new password</Label>
                <PasswordInput
                  id="update-user-confirm"
                  autoComplete="new-password"
                  value={confirmPassword}
                  maxLength={PASSWORD_MAX_LENGTH}
                  disabled={busy}
                  onChange={(event) => {
                    setConfirmPassword(event.target.value)
                    if (errors.confirmPassword) {
                      setErrors((prev) => ({ ...prev, confirmPassword: undefined }))
                    }
                  }}
                  error={Boolean(errors.confirmPassword)}
                />
                {errors.confirmPassword ? (
                  <p className="text-xs text-red-500">{errors.confirmPassword}</p>
                ) : null}
              </div>

              {user.employee ? (
                <div className="space-y-2">
                  <Label>Punch location</Label>
                  <Select
                    value={effectivePunchMode}
                    onValueChange={(value) => setPunchMode(value as EmployeePunchMode)}
                    disabled={busy}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="OFFICE">Office (biometric)</SelectItem>
                      <SelectItem value="CLIENT_LOCATION">Client location (web check-in)</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-slate-500">
                    Client location staff check in and out from the website with a photo on every
                    working day. Biometric punches still count on days they don&apos;t check in.
                  </p>
                </div>
              ) : null}

              <Feature name="users.assignRoles">
                <Feature name="module.roles">
                  <div className="space-y-2">
                    <Label>Assign additional role</Label>
                    <Select
                      value={roleChoice}
                      onValueChange={setRoleChoice}
                      disabled={busy || rolesQuery.isLoading}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Keep current roles" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={KEEP_ROLES}>Keep current roles</SelectItem>
                        {assignableRoles.map((role) => (
                          <SelectItem key={role.id} value={role.id}>
                            {role.name} ({role.code})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-slate-500">
                      Current roles:{' '}
                      {user.roles.length
                        ? user.roles.map((role) => role.code).join(', ')
                        : 'none'}
                      .{' '}
                      {rbac?.roleCode === 'HR_ADMIN'
                        ? 'You can only assign roles whose permissions you already hold.'
                        : 'SUPER_ADMIN may only be assigned by a Super Admin.'}
                    </p>
                  </div>
                </Feature>
              </Feature>
            </>
          ) : null}

          {errors.form ? <p className="text-xs text-red-500">{errors.form}</p> : null}

          {formError ? (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600"
            >
              {formError}
            </p>
          ) : null}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={busy}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={busy || !user}>
              {busy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Saving...
                </>
              ) : (
                'Update user'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

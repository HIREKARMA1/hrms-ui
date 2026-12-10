/**
 * User Management: list, view, update, deactivate/activate via `/users` APIs.
 * Authenticated only — no mock users are shown.
 */
import { Eye, Pencil, Search, UserCheck, UserX } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

import { useAppDispatch } from '@/app/store/hooks'
import { useAuthenticatedUser } from '@/features/auth/hooks/useAuthenticatedUser'
import { patchCurrentUser } from '@/features/auth/store/authSlice'
import { Feature } from '@/features/rbac/components/Feature'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  SmoothRefreshButton,
  SmoothRefreshFrame,
  useSmoothRefresh,
} from '@/components/ui/smooth-refresh'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { TablePagination } from '@/components/ui/table-pagination'
import { getApiErrorMessage } from '@/services/api/errors'

import { USERS_PAGE_SIZE, useListUsersQuery } from '../api/usersApi'
import type { BackendUser, BackendUserRole } from '../api/usersApi.types'
import { ActivateUserDialog } from '../components/ActivateUserDialog'
import { DeactivateUserDialog } from '../components/DeactivateUserDialog'
import { UpdateUserDialog } from '../components/UpdateUserDialog'
import { UserDetailDialog } from '../components/UserDetailDialog'
import { formatUserDisplayName } from '../utils/userDisplayName'

const SEARCH_DEBOUNCE_MS = 350
const ALL = '__all__'

type Notice = { tone: 'success' | 'error'; text: string }

const LEGACY_ROLES: BackendUserRole[] = ['SUPER_ADMIN', 'HR_ADMIN', 'MANAGER', 'EMPLOYEE']

export function UsersPage() {
  const dispatch = useAppDispatch()
  const { user: actor } = useAuthenticatedUser()
  const [searchParams] = useSearchParams()
  const activeFromUrl = searchParams.get('active')
  const initialActive =
    activeFromUrl === 'true' ? 'true' : activeFromUrl === 'false' ? 'false' : ALL
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [role, setRole] = useState<string>(ALL)
  const [isActive, setIsActive] = useState<string>(initialActive)
  const [roleCode, setRoleCode] = useState('')
  const [updateOpen, setUpdateOpen] = useState(false)
  const [updateUserId, setUpdateUserId] = useState<string | null>(null)
  /** Remount Update dialog after each close so the next open is always blank. */
  const [updateDialogKey, setUpdateDialogKey] = useState(0)
  const [detailId, setDetailId] = useState<string | null>(null)
  const [deactivateTarget, setDeactivateTarget] = useState<BackendUser | null>(null)
  const [activateTarget, setActivateTarget] = useState<BackendUser | null>(null)
  const [notice, setNotice] = useState<Notice | null>(null)

  const openUpdateDialog = (userId?: string) => {
    setUpdateUserId(userId ?? null)
    setUpdateOpen(true)
  }

  const handleUserUpdated = (user: BackendUser, detail?: string) => {
    setNotice({
      tone: 'success',
      text: detail ? `${detail} (${user.email})` : `Updated ${user.email}.`,
    })
    // Keep the signed-in session email in sync when admins update their own account.
    if (actor?.id === user.id && actor.email !== user.email) {
      dispatch(patchCurrentUser({ id: user.id, email: user.email }))
    }
  }

  useEffect(() => {
    setIsActive(initialActive)
  }, [initialActive])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim())
      setPage(1)
    }, SEARCH_DEBOUNCE_MS)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  const list = useListUsersQuery({
    page,
    limit: USERS_PAGE_SIZE,
    ...(search ? { search } : {}),
    ...(role !== ALL ? { role: role as BackendUserRole } : {}),
    ...(isActive === 'true' ? { isActive: true } : isActive === 'false' ? { isActive: false } : {}),
    ...(roleCode.trim() ? { roleCode: roleCode.trim() } : {}),
  })

  const items = list.data?.items ?? []
  const pagination = list.data?.pagination
  const totalPages = pagination?.totalPages ?? 0
  const hasListData = Boolean(list.data)
  const isInitialLoad = list.isLoading && !hasListData
  const refresh = useSmoothRefresh({ isFetching: list.isFetching && hasListData })

  const handleRefresh = () =>
    void refresh.run(async () => {
      const result = await list.refetch()
      if (result.error) {
        setNotice({
          tone: 'error',
          text: getApiErrorMessage(result.error, 'Could not refresh users.'),
        })
      }
    })

  return (
    <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-6 pb-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy">User Management</h1>
          <p className="mt-1 text-sm text-text-secondary">
            Accounts from the HRMS API. Update email, password, and roles when permitted.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <SmoothRefreshButton
            isRefreshing={refresh.isRefreshing}
            disabled={isInitialLoad}
            onRefresh={handleRefresh}
          />
          <Feature name="users.update">
            <Button type="button" onClick={() => openUpdateDialog()}>
              <Pencil className="mr-2 h-4 w-4" />
              Update user
            </Button>
          </Feature>
        </div>
      </div>

      {notice ? (
        <p
          role="status"
          className={
            notice.tone === 'success'
              ? 'rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900'
              : 'rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700'
          }
        >
          {notice.text}
        </p>
      ) : null}

      <div className="grid gap-3 rounded-2xl border border-border-soft bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
        <label className="relative block sm:col-span-2">
          <span className="mb-1.5 block text-xs font-medium text-slate-500">Search email</span>
          <Search className="pointer-events-none absolute bottom-2.5 left-3 h-4 w-4 text-slate-400" />
          <Input
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search by email"
            className="pl-9"
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-slate-500">Legacy role</span>
          <Select
            value={role}
            onValueChange={(value) => {
              setRole(value)
              setPage(1)
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="All roles" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All</SelectItem>
              {LEGACY_ROLES.map((code) => (
                <SelectItem key={code} value={code}>
                  {code}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-slate-500">Status</span>
          <Select
            value={isActive}
            onValueChange={(value) => {
              setIsActive(value)
              setPage(1)
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All</SelectItem>
              <SelectItem value="true">Active</SelectItem>
              <SelectItem value="false">Inactive</SelectItem>
            </SelectContent>
          </Select>
        </label>
        <label className="block sm:col-span-2 lg:col-span-4">
          <span className="mb-1.5 block text-xs font-medium text-slate-500">
            Dynamic role code (optional)
          </span>
          <Input
            value={roleCode}
            onChange={(event) => {
              setRoleCode(event.target.value.toUpperCase())
              setPage(1)
            }}
            placeholder="e.g. HR_ADMIN"
          />
        </label>
      </div>

      <SmoothRefreshFrame
        refreshing={refresh.isRefreshing && !isInitialLoad}
        className="rounded-2xl border border-border-soft bg-white shadow-sm"
      >
        {isInitialLoad ? (
          <div className="space-y-3 p-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : list.isError && !hasListData ? (
          <div className="space-y-3 p-6">
            <p role="alert" className="text-sm text-red-600">
              {getApiErrorMessage(list.error, 'Could not load users.')}
            </p>
            <Button type="button" variant="outline" onClick={handleRefresh}>
              Retry
            </Button>
          </div>
        ) : items.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">No users match these filters.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="min-w-[10rem]">Name</TableHead>
                <TableHead className="min-w-[12rem]">Email</TableHead>
                <TableHead>Legacy role</TableHead>
                <TableHead>Roles</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-center">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="font-medium text-navy">
                    {formatUserDisplayName(row)}
                  </TableCell>
                  <TableCell>{row.email}</TableCell>
                  <TableCell>{row.role}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {row.roles.length === 0 ? (
                        <span className="text-slate-400">—</span>
                      ) : (
                        row.roles.map((assigned) => (
                          <Badge key={assigned.id} variant="secondary">
                            {assigned.code}
                          </Badge>
                        ))
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={row.isActive ? 'success' : 'secondary'}>
                      {row.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`View ${row.email}`}
                        onClick={() => setDetailId(row.id)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Feature name="users.update">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Update ${row.email}`}
                          onClick={() => openUpdateDialog(row.id)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                      </Feature>
                      {row.isActive ? (
                        <Feature name="users.deactivate">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`Deactivate ${row.email}`}
                            onClick={() => setDeactivateTarget(row)}
                          >
                            <UserX className="h-4 w-4" />
                          </Button>
                        </Feature>
                      ) : (
                        <Feature name="users.activate">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`Activate ${row.email}`}
                            onClick={() => setActivateTarget(row)}
                          >
                            <UserCheck className="h-4 w-4" />
                          </Button>
                        </Feature>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </SmoothRefreshFrame>

      {pagination && totalPages > 0 ? (
        <TablePagination
          page={page}
          totalPages={totalPages}
          total={pagination.total}
          itemLabel="users"
          disabled={list.isFetching}
          onPageChange={setPage}
        />
      ) : null}

      <UpdateUserDialog
        key={updateDialogKey}
        open={updateOpen}
        initialUserId={updateUserId}
        onOpenChange={(open) => {
          setUpdateOpen(open)
          if (!open) {
            setUpdateUserId(null)
            setUpdateDialogKey((key) => key + 1)
          }
        }}
        onUpdated={(user, detail) => handleUserUpdated(user, detail)}
      />

      <UserDetailDialog
        userId={detailId}
        onOpenChange={(open) => {
          if (!open) setDetailId(null)
        }}
        onUpdated={(user) => handleUserUpdated(user)}
        onRequestDeactivate={(user) => setDeactivateTarget(user)}
        onRequestActivate={(user) => setActivateTarget(user)}
      />

      <DeactivateUserDialog
        user={deactivateTarget}
        onOpenChange={(open) => {
          if (!open) setDeactivateTarget(null)
        }}
        onDeactivated={(user, message) => {
          setNotice({ tone: 'success', text: `${message} (${user.email})` })
          setDeactivateTarget(null)
        }}
      />

      <ActivateUserDialog
        user={activateTarget}
        onOpenChange={(open) => {
          if (!open) setActivateTarget(null)
        }}
        onActivated={(user, message) => {
          setNotice({ tone: 'success', text: `${message} (${user.email})` })
          setActivateTarget(null)
        }}
      />
    </div>
  )
}

export default UsersPage

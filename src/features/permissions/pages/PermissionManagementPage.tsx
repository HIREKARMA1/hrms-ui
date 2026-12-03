import { RefreshCw } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import {
  SmoothRefreshButton,
  SmoothRefreshFrame,
  useSmoothRefresh,
} from '@/components/ui/smooth-refresh'
import { ToastBanner, useToast } from '@/hooks/useToast'
import { getApiErrorMessage } from '@/services/api/errors'

import {
  PERMISSIONS_MAX_LIMIT,
  useListPermissionsCatalogQuery,
  useListPermissionsQuery,
} from '../api/permissionsApi'
import { PermissionDetailsDrawer } from '../components/PermissionDetailsDrawer'
import { PermissionSummaryCards } from '../components/PermissionSummaryCards'
import { PermissionsFilterBar } from '../components/PermissionsFilterBar'
import { PermissionsTable } from '../components/PermissionsTable'
import type { ManagedPermission } from '../types/permissionManagement.types'
import {
  getPermissionModules,
  toManagedPermission,
} from '../utils/toManagedPermission'

const PAGE_SIZE = 8

export function PermissionManagementPage() {
  const { message, toast } = useToast()

  const [draftSearch, setDraftSearch] = useState('')
  const [draftModule, setDraftModule] = useState('all')
  const [appliedSearch, setAppliedSearch] = useState('')
  const [appliedModule, setAppliedModule] = useState('all')
  const [page, setPage] = useState(1)
  const [selectedPermission, setSelectedPermission] =
    useState<ManagedPermission | null>(null)

  const listArgs = useMemo(
    () => ({
      page,
      limit: PAGE_SIZE,
      ...(appliedSearch.trim() ? { search: appliedSearch.trim() } : {}),
      ...(appliedModule !== 'all' ? { module: appliedModule } : {}),
    }),
    [appliedModule, appliedSearch, page],
  )

  const listQuery = useListPermissionsQuery(listArgs)
  const catalogQuery = useListPermissionsCatalogQuery()
  const unfilteredStatsQuery = useListPermissionsQuery({ page: 1, limit: 1 })
  const moduleSeedQuery = useListPermissionsQuery(
    { page: 1, limit: PERMISSIONS_MAX_LIMIT },
    { skip: catalogQuery.isSuccess && (catalogQuery.data?.length ?? 0) > 0 },
  )

  const permissions = useMemo(
    () => (listQuery.data?.items ?? []).map(toManagedPermission),
    [listQuery.data?.items],
  )

  const catalog = useMemo(
    () => (catalogQuery.data ?? []).map(toManagedPermission),
    [catalogQuery.data],
  )

  const modules = useMemo(() => {
    if (catalog.length > 0) return getPermissionModules(catalog)
    const seedItems = (moduleSeedQuery.data?.items ?? []).map(toManagedPermission)
    if (seedItems.length > 0) return getPermissionModules(seedItems)
    return getPermissionModules(permissions)
  }, [catalog, moduleSeedQuery.data?.items, permissions])

  const summary = useMemo(() => {
    const listTotal = unfilteredStatsQuery.data?.pagination.total
    if (catalog.length > 0) {
      const usedInRoles = catalog.filter((item) => item.roleCount > 0).length
      return {
        total: catalog.length,
        usedInRoles,
        unused: catalog.length - usedInRoles,
      }
    }
    if (catalogQuery.isSuccess && (catalogQuery.data?.length ?? 0) === 0 && listTotal === 0) {
      return { total: 0, usedInRoles: 0, unused: 0 }
    }
    if (listTotal != null && listTotal > 0) {
      return { total: listTotal, usedInRoles: null, unused: null }
    }
    return { total: null, usedInRoles: null, unused: null }
  }, [
    catalog,
    catalogQuery.data?.length,
    catalogQuery.isSuccess,
    unfilteredStatsQuery.data?.pagination.total,
  ])

  const pagination = listQuery.data?.pagination
  const total = pagination?.total ?? 0
  const totalPages = Math.max(pagination?.totalPages ?? 1, 1)
  const safePage = Math.min(page, Math.max(totalPages, 1))

  useEffect(() => {
    if (page !== safePage) setPage(safePage)
  }, [page, safePage])

  const applyFilters = () => {
    setAppliedSearch(draftSearch)
    setAppliedModule(draftModule)
    setPage(1)
  }

  const handleRefresh = async () => {
    setSelectedPermission(null)
    const [listResult, catalogResult] = await Promise.all([
      listQuery.refetch(),
      catalogQuery.refetch(),
    ])
    const refreshError = listResult.error ?? catalogResult.error
    if (refreshError) {
      toast(getApiErrorMessage(refreshError, 'Could not refresh permissions.'))
      return
    }
    toast('Permissions list refreshed.')
  }

  const listError = listQuery.isError
    ? getApiErrorMessage(listQuery.error, 'Could not load permissions.')
    : null

  const catalogError = catalogQuery.isError
    ? getApiErrorMessage(catalogQuery.error, 'Could not load permission summary.')
    : null

  const refresh = useSmoothRefresh({
    isFetching:
      (listQuery.isFetching && Boolean(listQuery.data)) ||
      (catalogQuery.isFetching && Boolean(catalogQuery.data)),
  })

  return (
    <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-6">
      <ToastBanner message={message} />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="mb-1 text-xs font-medium text-text-secondary">
            Super Admin &gt; Permissions Management
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-navy">
            Permissions Management
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-text-secondary">
            Browse the live permission catalogue (read-only). To change who has access, assign
            permissions in{' '}
            <Link to="/superadmin/roles" className="font-medium text-[#0F766E] hover:underline">
              Role Management
            </Link>
            , then assign roles to users.
          </p>
        </div>
        <SmoothRefreshButton
          className="w-full shrink-0 sm:w-auto"
          variant="default"
          isRefreshing={refresh.isRefreshing}
          disabled={listQuery.isLoading}
          onRefresh={() => void refresh.run(() => handleRefresh())}
        />
      </div>

      {catalogError ? (
        <div className="flex flex-col gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950 sm:flex-row sm:items-center sm:justify-between">
          <p>
            Summary and module filters could not load the full catalogue.{' '}
            {catalogError}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="shrink-0 border-amber-300 bg-white"
            onClick={() => void catalogQuery.refetch()}
          >
            Retry catalogue
          </Button>
        </div>
      ) : null}

      <PermissionSummaryCards
        totalPermissions={summary.total}
        usedInRoles={summary.usedInRoles}
        unusedPermissions={summary.unused}
        loading={
          (catalogQuery.isLoading || unfilteredStatsQuery.isLoading) &&
          summary.total == null
        }
      />

      <SmoothRefreshFrame refreshing={refresh.isRefreshing} className="space-y-4">
        <PermissionsFilterBar
          search={draftSearch}
          onSearchChange={setDraftSearch}
          moduleFilter={draftModule}
          onModuleFilterChange={setDraftModule}
          modules={modules}
          onApply={applyFilters}
        />

        {listError ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-border-soft bg-white px-6 py-10 text-center shadow-sm">
            <p className="text-sm text-rose-700">{listError}</p>
            <Button
              type="button"
              variant="outline"
              className="gap-2"
              onClick={() => void listQuery.refetch()}
            >
              <RefreshCw className="h-4 w-4" />
              Retry
            </Button>
          </div>
        ) : listQuery.isLoading && !listQuery.data ? (
          <div className="rounded-2xl border border-border-soft bg-white px-6 py-12 text-center text-sm text-text-secondary shadow-sm">
            Loading permissions…
          </div>
        ) : (
          <PermissionsTable
            permissions={permissions}
            page={safePage}
            pageSize={PAGE_SIZE}
            total={total}
            onPageChange={setPage}
            onView={setSelectedPermission}
          />
        )}
      </SmoothRefreshFrame>

      <PermissionDetailsDrawer
        permission={selectedPermission}
        open={Boolean(selectedPermission)}
        onOpenChange={(open) => {
          if (!open) setSelectedPermission(null)
        }}
      />
    </div>
  )
}

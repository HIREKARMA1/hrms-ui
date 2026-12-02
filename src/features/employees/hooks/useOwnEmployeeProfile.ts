import { useMemo } from 'react'

import type { AuthUser } from '@/features/auth/types/auth.types'
import { useAppSelector } from '@/app/store/hooks'
import { selectCurrentUser } from '@/features/auth/store/authSlice'
import { useGetUserQuery } from '@/features/users/api/usersApi'
import type { BackendUser } from '@/features/users/api/usersApi.types'

import type { EmployeeRecord } from '../api/employeeMappers'
import { useGetEmployeeQuery, useGetMyEmployeeProfileQuery } from '../api/employeesApi'
import {
  canFetchLinkedEmployeeFromApi,
  canFetchUserProfileFromApi,
  hasFullEmployeeSelfServiceRecord,
} from '../utils/employeeProfileDisplay'

export type OwnEmployeeProfileSource = 'me' | 'linked' | null

export type OwnEmployeeProfileState = {
  authUser: AuthUser | null
  user: BackendUser | null
  record: EmployeeRecord | undefined
  source: OwnEmployeeProfileSource
  /** PATCH /employees/me is available only when profile came from self-service GET /employees/me. */
  allowSelfSave: boolean
  isLoading: boolean
  isRefreshing: boolean
  refresh: () => void
  employeeProfileDenied: boolean
  employeeProfileIncomplete: boolean
  useAccountFallback: boolean
  shouldFetchUser: boolean
  userDetailSkipped: boolean
  userLoadFailed: boolean
}

function isForbiddenError(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'status' in error && error.status === 403
}

/** RTK Query `isFetched` equivalent (typed on all hook result variants). */
function isQueryFinished(query: { isUninitialized: boolean; isSuccess: boolean; isError: boolean }) {
  return !query.isUninitialized && (query.isSuccess || query.isError)
}

export function useOwnEmployeeProfile(): OwnEmployeeProfileState {
  const authUser = useAppSelector(selectCurrentUser)
  const linkedId = authUser?.employeeId?.trim() ?? ''
  const canFetchLinked = canFetchLinkedEmployeeFromApi(authUser)

  const meQuery = useGetMyEmployeeProfileQuery()
  const meFull = hasFullEmployeeSelfServiceRecord(meQuery.data)

  const linkedQuery = useGetEmployeeQuery(linkedId, {
    skip: !linkedId || !canFetchLinked || meFull,
  })
  const linkedFull = hasFullEmployeeSelfServiceRecord(linkedQuery.data)

  const record = useMemo((): EmployeeRecord | undefined => {
    if (meFull && meQuery.data) return meQuery.data
    if (linkedFull && linkedQuery.data) return linkedQuery.data
    return undefined
  }, [meFull, meQuery.data, linkedFull, linkedQuery.data])

  const source: OwnEmployeeProfileSource = meFull ? 'me' : linkedFull ? 'linked' : null
  const allowSelfSave = source === 'me'

  const useAccountFallback = !record && (isQueryFinished(meQuery) || isQueryFinished(linkedQuery))
  const canFetchUser = canFetchUserProfileFromApi(authUser)
  const shouldFetchUser = useAccountFallback && canFetchUser && Boolean(authUser?.id)
  const userQuery = useGetUserQuery(authUser?.id ?? '', { skip: !shouldFetchUser })

  const waitingForLinked =
    canFetchLinked &&
    !meFull &&
    Boolean(linkedId) &&
    !isQueryFinished(linkedQuery) &&
    !linkedQuery.isError

  const isLoading =
    !record &&
    (meQuery.isLoading ||
      waitingForLinked ||
      (useAccountFallback && shouldFetchUser && userQuery.isLoading && !userQuery.data))

  const refresh = () => {
    void meQuery.refetch()
    if (canFetchLinked && linkedId && !meFull) void linkedQuery.refetch()
    if (shouldFetchUser) void userQuery.refetch()
  }

  const isRefreshing =
    meQuery.isFetching ||
    (canFetchLinked && !meFull && linkedQuery.isFetching) ||
    (shouldFetchUser && userQuery.isFetching)

  const meDenied = isForbiddenError(meQuery.error)
  const linkedDenied = isForbiddenError(linkedQuery.error)
  const employeeProfileDenied =
    !record && (meDenied || (canFetchLinked && linkedDenied && isQueryFinished(meQuery)))

  const employeeProfileIncomplete = Boolean(
    (meQuery.data && !meFull) || (linkedQuery.data && !linkedFull),
  )

  return {
    authUser: authUser ?? null,
    user: userQuery.data ?? null,
    record,
    source,
    allowSelfSave,
    isLoading,
    isRefreshing,
    refresh,
    employeeProfileDenied,
    employeeProfileIncomplete,
    useAccountFallback,
    shouldFetchUser,
    userDetailSkipped: useAccountFallback && !canFetchUser,
    userLoadFailed: shouldFetchUser && userQuery.isError,
  }
}
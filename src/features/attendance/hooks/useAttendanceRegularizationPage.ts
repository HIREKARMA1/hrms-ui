/**
 * Regularization page: list, create (POST), revoke (DELETE).
 */
import { useCallback, useMemo, useState } from 'react'

import { useAuthenticatedUser } from '@/features/auth/hooks/useAuthenticatedUser'
import { useOptionalRbacSession } from '@/features/rbac/hooks/useRbacSession'
import { getApiErrorMessage } from '@/services/api/errors'

import type { AttendanceRegularizationFormValues } from '../components/regularization/AttendanceRegularizationForm'
import {
  useListAttendanceRegularizationRequestsQuery,
  useListMyAttendanceRegularizationRequestsQuery,
  useReviewAttendanceRegularizationRequestMutation,
} from '../api/attendanceRegularizationApi'
import {
  useAttendanceRegularizationList,
  useAttendanceRegularizationMutations,
} from './useAttendanceRegularizationQueries'

export function useAttendanceRegularizationPage() {
  const { user } = useAuthenticatedUser()
  const rbac = useOptionalRbacSession()
  const isEmployeeWorkspace = rbac?.roleCode === 'EMPLOYEE'
  const linkedEmployeeId = user?.employeeId ?? ''

  const listQuery = useMemo(
    () => ({
      page: 1,
      limit: 50,
      includeRevoked: true,
      ...(isEmployeeWorkspace && linkedEmployeeId ? { employeeId: linkedEmployeeId } : {}),
    }),
    [isEmployeeWorkspace, linkedEmployeeId],
  )

  const list = useAttendanceRegularizationList(listQuery)
  const { createRegularization, revokeRegularization, canRegularize, isCreating, isRevoking } =
    useAttendanceRegularizationMutations()
  const canSubmitRequest = canRegularize || isEmployeeWorkspace
  const pendingRequests = useListAttendanceRegularizationRequestsQuery(
    { status: 'PENDING', page: 1, limit: 100 },
    { skip: !canRegularize },
  )
  const myRequests = useListMyAttendanceRegularizationRequestsQuery(
    { page: 1, limit: 100 },
    { skip: !linkedEmployeeId },
  )
  const [reviewRequest, reviewState] = useReviewAttendanceRegularizationRequestMutation()

  const [revokeTargetId, setRevokeTargetId] = useState<string | null>(null)

  const createTargetEmployeeId = useCallback(
    (values: AttendanceRegularizationFormValues) =>
      isEmployeeWorkspace ? linkedEmployeeId : values.employeeId.trim(),
    [isEmployeeWorkspace, linkedEmployeeId],
  )

  const submitCreate = useCallback(
    async (values: AttendanceRegularizationFormValues) => {
      if (!canSubmitRequest) return { ok: false as const, message: 'Permission denied.' }
      const employeeId = createTargetEmployeeId(values)
      if (!employeeId) {
        return {
          ok: false as const,
          message: isEmployeeWorkspace
            ? 'Your login is not linked to an employee record.'
            : 'Employee ID is required.',
        }
      }
      if (!values.type.trim()) return { ok: false as const, message: 'Type is required.' }
      try {
        await createRegularization({
          employeeId,
          body: {
            type: values.type.trim(),
            dates: [values.attendanceDate],
            reason: values.reason.trim(),
          },
        }).unwrap()
        await Promise.all([list.refetch(), myRequests.refetch(), pendingRequests.refetch()])
        return { ok: true as const, message: 'Request submitted for HR approval.' }
      } catch (error) {
        return { ok: false as const, message: getApiErrorMessage(error, 'Could not submit.') }
      }
    },
    [
      canSubmitRequest,
      createRegularization,
      createTargetEmployeeId,
      isEmployeeWorkspace,
      list,
      myRequests,
      pendingRequests,
    ],
  )

  const confirmRevoke = useCallback(
    async (reason: string) => {
      if (!revokeTargetId) return { ok: false as const, message: 'No record selected.' }
      try {
        await revokeRegularization({ id: revokeTargetId, body: { reason } }).unwrap()
        setRevokeTargetId(null)
        await list.refetch()
        return { ok: true as const, message: 'Regularization revoked.' }
      } catch (error) {
        return { ok: false as const, message: getApiErrorMessage(error, 'Could not revoke.') }
      }
    },
    [list, revokeRegularization, revokeTargetId],
  )

  const submitReview = useCallback(
    async (id: string, decision: 'APPROVE' | 'REJECT', reason?: string) => {
      try {
        await reviewRequest({ id, body: { decision, ...(reason ? { reason } : {}) } }).unwrap()
        await Promise.all([pendingRequests.refetch(), list.refetch(), myRequests.refetch()])
        return {
          ok: true as const,
          message: decision === 'APPROVE' ? 'Request approved.' : 'Request rejected.',
        }
      } catch (error) {
        return { ok: false as const, message: getApiErrorMessage(error, 'Could not review request.') }
      }
    },
    [list, myRequests, pendingRequests, reviewRequest],
  )

  return {
    isEmployeeWorkspace,
    linkedEmployeeId,
    canRegularize,
    canSubmitRequest,
    list,
    items: list.data?.items ?? [],
    isCreating,
    isRevoking,
    revokeTargetId,
    setRevokeTargetId,
    submitCreate,
    confirmRevoke,
    pendingRequests,
    myRequests,
    submitReview,
    isReviewing: reviewState.isLoading,
    reviewRequestId: reviewState.originalArgs?.id ?? null,
  }
}

import { useState } from 'react'

import { getApiErrorMessage } from '@/services/api/errors'

import { useReviewPayrollVariableMutation } from '../api/payrollApi'
import type { VariableEntryDto } from '../types/variablePay'

/** Approve / reject one overtime or incentive entry, tracking the busy row. */
export function useVariableReview(showToast: (message: string) => void, noun: string) {
  const [review, reviewState] = useReviewPayrollVariableMutation()
  const [busyId, setBusyId] = useState<string | null>(null)
  const [rejecting, setRejecting] = useState<VariableEntryDto | null>(null)

  async function run(row: VariableEntryDto, status: 'APPROVED' | 'REJECTED', reason?: string) {
    setBusyId(row.id)
    try {
      await review({ id: row.id, status, reason }).unwrap()
      showToast(
        status === 'APPROVED'
          ? `${noun} approved for ${row.employeeName}.`
          : `${noun} rejected for ${row.employeeName}.`,
      )
      setRejecting(null)
    } catch (error) {
      showToast(getApiErrorMessage(error, `Could not update the ${noun.toLowerCase()}.`))
    } finally {
      setBusyId(null)
    }
  }

  return {
    busyId,
    rejecting,
    rejectBusy: reviewState.isLoading,
    approve: (row: VariableEntryDto) => void run(row, 'APPROVED'),
    askReject: setRejecting,
    cancelReject: () => setRejecting(null),
    confirmReject: (reason: string) => {
      if (rejecting) void run(rejecting, 'REJECTED', reason)
    },
  }
}

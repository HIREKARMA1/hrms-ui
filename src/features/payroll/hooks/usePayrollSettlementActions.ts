/**
 * Context actions for final settlements.
 * Composed into usePayrollProviderState by PayrollProvider.
 */

import { useCallback, type Dispatch, type SetStateAction } from 'react'

import { saveFinalSettlement, setSettlementStatus } from '../services/payrollService'
import type { FinalSettlement, SettlementStatus } from '../types/finalSettlement'

export function usePayrollSettlementActions(
  setSettlements: Dispatch<SetStateAction<FinalSettlement[]>>,
) {
  const upsertSettlement = useCallback(async (settlement: FinalSettlement) => {
    const saved = await saveFinalSettlement(settlement)
    setSettlements((rows) => {
      const index = rows.findIndex((item) => item.id === saved.id)
      if (index >= 0) {
        const next = [...rows]
        next[index] = saved
        return next
      }
      return [saved, ...rows]
    })
    return saved
  }, [setSettlements])

  const updateSettlementStatus = useCallback(
    async (id: string, status: SettlementStatus, reason?: string) => {
      const saved = await setSettlementStatus(id, status, reason)
      setSettlements((rows) => rows.map((item) => (item.id === id ? saved : item)))
      return saved
    },
    [setSettlements],
  )

  return { upsertSettlement, updateSettlementStatus }
}

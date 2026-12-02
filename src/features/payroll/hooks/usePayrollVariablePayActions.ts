/**
 * Context actions for overtime, bonus, incentives, and settlements.
 * Uses live payrollApi when authenticated; otherwise mock service helpers.
 */

import { useCallback, type Dispatch, type SetStateAction } from 'react'

import { store } from '@/app/store'

import { payrollApi } from '../api/payrollApi'
import {
  saveBonusRun,
  saveFinalSettlement,
  saveIncentiveEntry,
  saveOvertimeEntry,
  setBonusRunStatus,
  setIncentiveStatus,
  setOvertimeStatus,
  setSettlementStatus,
} from '../services/payrollService'
import type { FinalSettlement, SettlementStatus } from '../types/finalSettlement'
import type {
  BonusRun,
  IncentiveEntry,
  ItemApprovalStatus,
  OvertimeEntry,
} from '../types/variablePay'

type VariablePayState = {
  setOvertime: Dispatch<SetStateAction<OvertimeEntry[]>>
  setIncentives: Dispatch<SetStateAction<IncentiveEntry[]>>
  setBonusRuns: Dispatch<SetStateAction<BonusRun[]>>
  setSettlements: Dispatch<SetStateAction<FinalSettlement[]>>
}

function hasToken() {
  return Boolean(store.getState().auth.accessToken)
}

function toApiStatus(status: ItemApprovalStatus): 'APPROVED' | 'REJECTED' {
  return status === 'Approved' ? 'APPROVED' : 'REJECTED'
}

function monthToPeriod(month: string) {
  return month.length === 7 ? `${month}-01` : month.slice(0, 10)
}

export function usePayrollVariablePayActions({
  setOvertime,
  setIncentives,
  setBonusRuns,
  setSettlements,
}: VariablePayState) {
  const upsertOvertime = useCallback(
    async (entry: OvertimeEntry) => {
      if (!hasToken()) {
        const saved = await saveOvertimeEntry(entry)
        setOvertime((rows) => {
          const index = rows.findIndex((item) => item.id === saved.id)
          if (index >= 0) {
            const next = [...rows]
            next[index] = saved
            return next
          }
          return [saved, ...rows]
        })
        return saved
      }
      const created = (await store
        .dispatch(
          payrollApi.endpoints.createPayrollVariable.initiate({
            employeeId: entry.employeeId,
            type: 'OVERTIME',
            periodMonth: monthToPeriod(entry.payrollMonth),
            amount: entry.amount,
            hours: entry.hours,
            rate: entry.ratePerHour,
            description: entry.note ?? null,
          }),
        )
        .unwrap()) as Record<string, unknown>
      const saved: OvertimeEntry = {
        ...entry,
        id: String(created.id ?? entry.id),
        status: 'Pending approval',
      }
      setOvertime((rows) => [saved, ...rows.filter((r) => r.id !== saved.id)])
      return saved
    },
    [setOvertime],
  )

  const updateOvertimeStatus = useCallback(
    async (id: string, status: ItemApprovalStatus, reason?: string) => {
      if (!hasToken()) {
        const saved = await setOvertimeStatus(id, status, reason)
        setOvertime((rows) => rows.map((item) => (item.id === id ? saved : item)))
        return saved
      }
      if (status === 'Pending approval') {
        throw new Error('Cannot revert to pending via API')
      }
      await store
        .dispatch(
          payrollApi.endpoints.reviewPayrollVariable.initiate({
            id,
            status: toApiStatus(status),
          }),
        )
        .unwrap()
      const saved: OvertimeEntry = {
        id,
        employeeId: '',
        payrollMonth: '',
        hours: 0,
        ratePerHour: 0,
        amount: 0,
        source: 'Manual',
        status,
        rejectionReason: reason,
      }
      setOvertime((rows) =>
        rows.map((item) =>
          item.id === id ? { ...item, status, rejectionReason: reason } : item,
        ),
      )
      return { ...saved, ...{ id, status, rejectionReason: reason } }
    },
    [setOvertime],
  )

  const upsertIncentive = useCallback(
    async (entry: IncentiveEntry) => {
      if (!hasToken()) {
        const saved = await saveIncentiveEntry(entry)
        setIncentives((rows) => {
          const index = rows.findIndex((item) => item.id === saved.id)
          if (index >= 0) {
            const next = [...rows]
            next[index] = saved
            return next
          }
          return [saved, ...rows]
        })
        return saved
      }
      const created = (await store
        .dispatch(
          payrollApi.endpoints.createPayrollVariable.initiate({
            employeeId: entry.employeeId,
            type: 'INCENTIVE',
            periodMonth: monthToPeriod(entry.payrollMonth),
            amount: entry.amount,
            description: entry.note ?? entry.incentiveType,
          }),
        )
        .unwrap()) as Record<string, unknown>
      const saved: IncentiveEntry = {
        ...entry,
        id: String(created.id ?? entry.id),
        status: 'Pending approval',
      }
      setIncentives((rows) => [saved, ...rows.filter((r) => r.id !== saved.id)])
      return saved
    },
    [setIncentives],
  )

  const updateIncentiveStatus = useCallback(
    async (id: string, status: ItemApprovalStatus, reason?: string) => {
      if (!hasToken()) {
        const saved = await setIncentiveStatus(id, status, reason)
        setIncentives((rows) => rows.map((item) => (item.id === id ? saved : item)))
        return saved
      }
      if (status === 'Pending approval') {
        throw new Error('Cannot revert to pending via API')
      }
      await store
        .dispatch(
          payrollApi.endpoints.reviewPayrollVariable.initiate({
            id,
            status: toApiStatus(status),
          }),
        )
        .unwrap()
      setIncentives((rows) =>
        rows.map((item) =>
          item.id === id ? { ...item, status, rejectionReason: reason } : item,
        ),
      )
      return {
        id,
        employeeId: '',
        payrollMonth: '',
        incentiveType: 'Other' as const,
        amount: 0,
        status,
        rejectionReason: reason,
      }
    },
    [setIncentives],
  )

  const upsertBonusRun = useCallback(
    async (run: BonusRun) => {
      if (!hasToken()) {
        const saved = await saveBonusRun(run)
        setBonusRuns((rows) => {
          const index = rows.findIndex((item) => item.id === saved.id)
          if (index >= 0) {
            const next = [...rows]
            next[index] = saved
            return next
          }
          return [saved, ...rows]
        })
        return saved
      }
      const included = run.lines.filter((l) => l.included && l.amount > 0)
      const createdIds: string[] = []
      for (const line of included) {
        const created = (await store
          .dispatch(
            payrollApi.endpoints.createPayrollVariable.initiate({
              employeeId: line.employeeId,
              type: 'BONUS',
              periodMonth: monthToPeriod(run.payoutMonth),
              amount: line.amount,
              description: `${run.bonusType} · ${run.periodLabel}`,
            }),
          )
          .unwrap()) as Record<string, unknown>
        createdIds.push(String(created.id))
      }
      const saved: BonusRun = {
        ...run,
        id: createdIds[0] ?? run.id,
        status: 'Draft',
      }
      setBonusRuns((rows) => [saved, ...rows.filter((r) => r.id !== saved.id)])
      return saved
    },
    [setBonusRuns],
  )

  const updateBonusRunStatus = useCallback(
    async (id: string, status: BonusRun['status']) => {
      if (!hasToken()) {
        const saved = await setBonusRunStatus(id, status)
        setBonusRuns((rows) => rows.map((item) => (item.id === id ? saved : item)))
        return saved
      }
      if (status === 'Approved' || status === 'Paid') {
        await store
          .dispatch(
            payrollApi.endpoints.reviewPayrollVariable.initiate({
              id,
              status: 'APPROVED',
            }),
          )
          .unwrap()
      }
      setBonusRuns((rows) => rows.map((item) => (item.id === id ? { ...item, status } : item)))
      return {
        id,
        bonusType: 'Other' as const,
        periodLabel: '',
        payoutMonth: '',
        status,
        lines: [],
        createdAt: '',
      }
    },
    [setBonusRuns],
  )

  const upsertSettlement = useCallback(
    async (settlement: FinalSettlement) => {
      if (!hasToken()) {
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
      }
      const components = [
        ...settlement.earningsLines.map((l) => ({
          code: l.id || 'EARN',
          label: l.label,
          amount: l.amount,
        })),
        ...settlement.deductionLines.map((l) => ({
          code: l.id || 'DED',
          label: l.label,
          amount: -Math.abs(l.amount),
        })),
      ]
      const created = (await store
        .dispatch(
          payrollApi.endpoints.createFinalSettlement.initiate({
            employeeId: settlement.employeeId,
            lastWorkingDay: settlement.lastWorkingDay.slice(0, 10),
            leaveEncashmentAmt: 0,
            notes: null,
            components,
          }),
        )
        .unwrap()) as Record<string, unknown>
      const saved: FinalSettlement = {
        ...settlement,
        id: String(created.id ?? settlement.id),
        status: 'Pending approval',
        netPayable: Number(created.netPayable ?? settlement.netPayable),
      }
      setSettlements((rows) => [saved, ...rows.filter((r) => r.id !== saved.id)])
      return saved
    },
    [setSettlements],
  )

  const updateSettlementStatus = useCallback(
    async (id: string, status: SettlementStatus, reason?: string) => {
      if (!hasToken()) {
        const saved = await setSettlementStatus(id, status, reason)
        setSettlements((rows) => rows.map((item) => (item.id === id ? saved : item)))
        return saved
      }
      if (status === 'Approved' || status === 'Paid') {
        await store.dispatch(payrollApi.endpoints.lockFinalSettlement.initiate(id)).unwrap()
      }
      setSettlements((rows) =>
        rows.map((item) =>
          item.id === id ? { ...item, status, rejectionReason: reason } : item,
        ),
      )
      return {
        id,
        employeeId: '',
        resignationDate: '',
        lastWorkingDay: '',
        noticePeriodDaysRequired: 0,
        noticeDaysServed: 0,
        status,
        earningsLines: [],
        deductionLines: [],
        tds: 0,
        totalEarnings: 0,
        totalDeductions: 0,
        netPayable: 0,
        timeline: [],
        rejectionReason: reason,
      }
    },
    [setSettlements],
  )

  return {
    upsertOvertime,
    updateOvertimeStatus,
    upsertIncentive,
    updateIncentiveStatus,
    upsertBonusRun,
    updateBonusRunStatus,
    upsertSettlement,
    updateSettlementStatus,
  }
}

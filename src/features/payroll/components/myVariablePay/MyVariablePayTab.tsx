/**
 * Employee portal: this month's overtime, bonus and incentives with status,
 * plus Request overtime.
 */

import { Clock3, Gift, IndianRupee, Plus, Timer, TrendingUp } from 'lucide-react'
import { useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { LeaveEmployeeLinkNotice } from '@/features/leave/components/shared/LeaveEmployeeLinkNotice'
import { useLeaveViewer } from '@/features/leave/hooks/useLeaveViewer'
import { cn } from '@/lib/utils'
import { getApiErrorMessage } from '@/services/api/errors'

import { useGetMyVariablePayQuery } from '../../api/payrollApi'
import { usePayroll } from '../../hooks/usePayroll'
import { usePayrollToast } from '../../hooks/usePayrollToast'
import { useVariablePaySegment } from '../../hooks/useVariablePaySegment'
import type { VariableEntryDto } from '../../types/variablePay'
import { formatCurrency } from '../../utils/formatCurrency'
import { formatMonth } from '../../utils/formatMonth'
import { formatDay, formatHours, monthParts } from '../../utils/variablePayView'
import { payrollThClass, payrollTheadClass, payrollTrClass } from '../shared/payrollTableLayout'
import { PayrollVariableNote } from '../variablePay/PayrollVariableNote'
import { VariablePaySegment } from '../variablePay/VariablePaySegment'
import { VariableSourcePill, VariableStatusPill } from '../variablePay/VariableStatusPill'
import { RequestOvertimeDialog } from './RequestOvertimeDialog'

type CardTone = 'primary' | 'neutral' | 'success' | 'warning'

const TONE: Record<CardTone, string> = {
  primary: 'bg-hrms-lavender text-hrms-primary',
  neutral: 'bg-hrms-muted-bg text-hrms-text-secondary',
  success: 'bg-hrms-success/10 text-hrms-success',
  warning: 'bg-hrms-warning/10 text-hrms-warning',
}

function SummaryCard({
  label,
  value,
  hint,
  icon: Icon,
  tone,
}: {
  label: string
  value: string
  hint: string
  icon: typeof Timer
  tone: CardTone
}) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-xl border border-hrms-border bg-white p-4">
      <div className="min-w-0">
        <p className="text-sm font-medium text-hrms-text-secondary">{label}</p>
        <p className="mt-1.5 text-xl font-bold tabular-nums text-hrms-navy">{value}</p>
        <p className="mt-0.5 truncate text-xs text-hrms-text-muted">{hint}</p>
      </div>
      <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', TONE[tone])}>
        <Icon className="h-5 w-5" aria-hidden />
      </div>
    </div>
  )
}

function EmptyRow({ colSpan, text }: { colSpan: number; text: string }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-4 py-8 text-center text-hrms-text-secondary">
        {text}
      </td>
    </tr>
  )
}

const CELL = 'px-4 py-3'

function OvertimeRows({ rows }: { rows: VariableEntryDto[] }) {
  return (
    <table className="w-full min-w-[760px] text-left text-sm">
      <thead className={payrollTheadClass}>
        <tr>
          <th className={payrollThClass('text')}>Date</th>
          <th className={payrollThClass('text')}>Time</th>
          <th className={payrollThClass('money')}>Hours</th>
          <th className={payrollThClass('money')}>Rate / hr</th>
          <th className={payrollThClass('money')}>Amount</th>
          <th className={payrollThClass('text')}>Source</th>
          <th className={payrollThClass('text')}>Status</th>
        </tr>
      </thead>
      <tbody>
        {rows.length === 0 ? (
          <EmptyRow colSpan={7} text="No overtime this month." />
        ) : (
          rows.map((r) => (
            <tr key={r.id} className={payrollTrClass}>
              <td className={cn(CELL, 'font-medium text-hrms-navy')}>{formatDay(r.workDate)}</td>
              <td className={cn(CELL, 'text-hrms-text-secondary')}>
                {r.fromTime && r.toTime ? `${r.fromTime}–${r.toTime}` : '—'}
              </td>
              <td className={cn(CELL, 'text-right tabular-nums')}>{formatHours(r.hours)}</td>
              <td className={cn(CELL, 'text-right tabular-nums text-hrms-text-secondary')}>
                {r.rate != null ? formatCurrency(r.rate) : '—'}
              </td>
              <td className={cn(CELL, 'text-right font-semibold tabular-nums text-hrms-navy')}>
                {formatCurrency(r.amount)}
              </td>
              <td className={CELL}>
                <VariableSourcePill source={r.source} />
              </td>
              <td className={CELL}>
                <VariableStatusPill status={r.status} title={r.rejectionReason} />
                {r.status === 'REJECTED' && r.rejectionReason ? (
                  <p className="mt-1 max-w-56 truncate text-xs text-rose-700" title={r.rejectionReason}>
                    {r.rejectionReason}
                  </p>
                ) : null}
              </td>
            </tr>
          ))
        )}
      </tbody>
    </table>
  )
}

function AmountRows({ rows, kind }: { rows: VariableEntryDto[]; kind: 'bonus' | 'incentive' }) {
  return (
    <table className="w-full min-w-[640px] text-left text-sm">
      <thead className={payrollTheadClass}>
        <tr>
          <th className={payrollThClass('text')}>{kind === 'bonus' ? 'Bonus' : 'Type'}</th>
          <th className={payrollThClass('text')}>Month</th>
          <th className={payrollThClass('money')}>Amount</th>
          <th className={payrollThClass('text')}>{kind === 'bonus' ? 'Type' : 'Basis'}</th>
          <th className={payrollThClass('text')}>Status</th>
        </tr>
      </thead>
      <tbody>
        {rows.length === 0 ? (
          <EmptyRow colSpan={5} text={kind === 'bonus' ? 'No bonus this month.' : 'No incentives this month.'} />
        ) : (
          rows.map((r) => (
            <tr key={r.id} className={payrollTrClass}>
              <td className={cn(CELL, 'font-medium text-hrms-navy')}>
                {kind === 'bonus' ? (r.description ?? 'Bonus') : (r.subType ?? 'Incentive')}
              </td>
              <td className={cn(CELL, 'text-hrms-text-secondary')}>{formatMonth(r.periodMonth)}</td>
              <td className={cn(CELL, 'text-right font-semibold tabular-nums text-hrms-navy')}>
                {formatCurrency(r.amount)}
              </td>
              <td className={cn(CELL, 'max-w-72 truncate text-hrms-text-secondary')} title={r.basis ?? ''}>
                {kind === 'bonus' ? (r.subType ?? '—') : (r.basis ?? r.description ?? '—')}
              </td>
              <td className={CELL}>
                <VariableStatusPill status={r.status} title={r.rejectionReason} />
              </td>
            </tr>
          ))
        )}
      </tbody>
    </table>
  )
}

export function MyVariablePayTab() {
  const { payrollMonth } = usePayroll()
  const { viewer } = useLeaveViewer()
  const { showToast } = usePayrollToast()
  const { segment, setSegment, onKeyDown } = useVariablePaySegment()
  const [requesting, setRequesting] = useState(false)
  const { year, month } = monthParts(payrollMonth)
  const query = useGetMyVariablePayQuery({ year, month }, { skip: !viewer.employeeId })

  const items = useMemo(() => query.data?.items ?? [], [query.data])
  const byType = useMemo(
    () => ({
      overtime: items.filter((r) => r.type === 'OVERTIME'),
      bonus: items.filter((r) => r.type === 'BONUS'),
      incentive: items.filter((r) => r.type === 'INCENTIVE'),
    }),
    [items],
  )
  const s = query.data?.summary
  const counts = query.data?.counts

  if (!viewer.employeeId) {
    return (
      <div className="mx-auto max-w-3xl">
        <LeaveEmployeeLinkNotice />
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold text-hrms-navy">My Variable Pay</h2>
          <p className="mt-1 text-sm text-hrms-text-secondary">
            Overtime, bonus and incentives for {formatMonth(payrollMonth)}.
          </p>
        </div>
        <Button type="button" className="gap-1.5" onClick={() => setRequesting(true)}>
          <Plus className="h-4 w-4" aria-hidden />
          Request overtime
        </Button>
      </div>

      {query.isLoading ? (
        <p className="text-sm text-hrms-text-secondary">Loading variable pay…</p>
      ) : query.isError ? (
        <p className="text-sm text-rose-600">{getApiErrorMessage(query.error, 'Could not load variable pay')}</p>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <SummaryCard
              label="This month total"
              value={formatCurrency(s?.total ?? 0)}
              hint="Approved, added to salary"
              icon={IndianRupee}
              tone="primary"
            />
            <SummaryCard
              label="Overtime"
              value={formatCurrency(s?.overtime ?? 0)}
              hint={`${formatHours(s?.overtimeHours ?? 0)} approved`}
              icon={Timer}
              tone="neutral"
            />
            <SummaryCard
              label="Bonus"
              value={formatCurrency(s?.bonus ?? 0)}
              hint={s?.bonusLabel ?? 'No bonus this month'}
              icon={Gift}
              tone="success"
            />
            <SummaryCard
              label="Incentives"
              value={formatCurrency(s?.incentives ?? 0)}
              hint={s?.incentiveLabel ?? 'No incentives this month'}
              icon={TrendingUp}
              tone="success"
            />
            <SummaryCard
              label="Waiting for approval"
              value={formatCurrency(s?.pending ?? 0)}
              hint={`${s?.pendingCount ?? 0} request(s) with HR`}
              icon={Clock3}
              tone="warning"
            />
          </div>

          <PayrollVariableNote employee />

          <VariablePaySegment
            segment={segment}
            counts={
              counts ? { Overtime: counts.overtime, Bonus: counts.bonus, Incentives: counts.incentives } : undefined
            }
            onChange={setSegment}
            onKeyDown={onKeyDown}
          />

          <section
            role="tabpanel"
            aria-label={`My ${segment.toLowerCase()}`}
            className="overflow-hidden rounded-xl border border-hrms-border bg-white"
          >
            <div className="overflow-x-auto">
              {segment === 'Overtime' ? <OvertimeRows rows={byType.overtime} /> : null}
              {segment === 'Bonus' ? <AmountRows rows={byType.bonus} kind="bonus" /> : null}
              {segment === 'Incentives' ? <AmountRows rows={byType.incentive} kind="incentive" /> : null}
            </div>
          </section>
        </>
      )}

      {requesting ? (
        <RequestOvertimeDialog
          payrollMonth={payrollMonth}
          rate={query.data?.rate ?? null}
          onClose={() => setRequesting(false)}
          showToast={showToast}
        />
      ) : null}
    </div>
  )
}

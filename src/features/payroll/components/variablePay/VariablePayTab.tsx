/**
 * Variable Pay (HR / Super Admin): Overtime, Bonus and Incentives with counts,
 * month picker, Export and an action button that follows the active segment.
 */

import { Download, Plus } from 'lucide-react'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { getApiErrorMessage } from '@/services/api/errors'

import {
  useImportOvertimeFromAttendanceMutation,
  useListBonusRunsQuery,
  useListPayrollVariableQuery,
} from '../../api/payrollApi'
import { usePayroll } from '../../hooks/usePayroll'
import { usePayrollToast } from '../../hooks/usePayrollToast'
import { useVariablePaySegment, type VariablePaySegmentId } from '../../hooks/useVariablePaySegment'
import type { BonusRunDto, VariableCounts } from '../../types/variablePay'
import { downloadBlob } from '../../utils/downloadBlob'
import { formatMonth } from '../../utils/formatMonth'
import { bonusRunsCsv, incentivesCsv, monthParts, overtimeCsv } from '../../utils/variablePayView'
import { AddIncentiveDialog } from './AddIncentiveDialog'
import { AddOvertimeDialog } from './AddOvertimeDialog'
import { BonusRunDialog } from './BonusRunDialog'
import { BonusTab } from './BonusTab'
import { IncentivesTab } from './IncentivesTab'
import { OvertimeTab } from './OvertimeTab'
import { PayrollVariableNote } from './PayrollVariableNote'
import { VariablePaySegment } from './VariablePaySegment'

type DialogState =
  | { kind: 'overtime' }
  | { kind: 'incentive' }
  | { kind: 'bonus'; run: BonusRunDto | null }
  | null

const ACTION_LABEL: Record<VariablePaySegmentId, string> = {
  Overtime: 'Add overtime',
  Bonus: 'New bonus run',
  Incentives: 'Add incentive',
}

export function VariablePayTab() {
  const { payrollMonth } = usePayroll()
  const { showToast } = usePayrollToast()
  const { segment, setSegment, onKeyDown } = useVariablePaySegment()
  const [dialog, setDialog] = useState<DialogState>(null)
  const { year, month } = monthParts(payrollMonth)

  const overtimeQ = useListPayrollVariableQuery(
    { year, month, type: 'OVERTIME' },
    { skip: segment !== 'Overtime' },
  )
  const incentiveQ = useListPayrollVariableQuery(
    { year, month, type: 'INCENTIVE' },
    { skip: segment !== 'Incentives' },
  )
  const runsQ = useListBonusRunsQuery({ year, month }, { skip: segment !== 'Bonus' })
  const [importAttendance, importState] = useImportOvertimeFromAttendanceMutation()

  const counts: VariableCounts | undefined =
    (segment === 'Overtime' ? overtimeQ.data?.counts : segment === 'Bonus' ? runsQ.data?.counts : incentiveQ.data?.counts) ??
    overtimeQ.data?.counts ??
    runsQ.data?.counts ??
    incentiveQ.data?.counts

  function openAction() {
    if (segment === 'Overtime') setDialog({ kind: 'overtime' })
    else if (segment === 'Incentives') setDialog({ kind: 'incentive' })
    else setDialog({ kind: 'bonus', run: null })
  }

  function exportCsv() {
    const csv =
      segment === 'Overtime'
        ? overtimeCsv(overtimeQ.data?.items ?? [])
        : segment === 'Incentives'
          ? incentivesCsv(incentiveQ.data?.items ?? [])
          : bonusRunsCsv(runsQ.data?.items ?? [])
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, `${segment.toLowerCase()}-${payrollMonth}.csv`)
  }

  async function runImport() {
    try {
      const result = await importAttendance({ year, month }).unwrap()
      const parts = [`${result.created} overtime entr${result.created === 1 ? 'y' : 'ies'} imported for approval`]
      if (result.skippedNoSalary) parts.push(`${result.skippedNoSalary} skipped (no salary)`)
      if (result.failed) parts.push(`${result.failed} could not be read`)
      showToast(`${parts.join(' · ')}.`)
    } catch (error) {
      showToast(getApiErrorMessage(error, 'Could not import overtime from attendance.'))
    }
  }

  const errorText = (error: unknown, fallback: string) => (error ? getApiErrorMessage(error, fallback) : null)

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h2 className="text-xl font-bold text-hrms-navy">Variable pay</h2>
          <p className="mt-1 text-sm text-hrms-text-secondary">
            Overtime, bonus and incentives for {formatMonth(payrollMonth)}.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" className="gap-1.5" onClick={exportCsv}>
            <Download className="h-4 w-4" aria-hidden />
            Export
          </Button>
          <Button type="button" className="gap-1.5" onClick={openAction}>
            <Plus className="h-4 w-4" aria-hidden />
            {ACTION_LABEL[segment]}
          </Button>
        </div>
      </div>

      <VariablePaySegment
        segment={segment}
        counts={
          counts
            ? { Overtime: counts.overtime, Bonus: counts.bonus, Incentives: counts.incentives }
            : undefined
        }
        onChange={setSegment}
        onKeyDown={onKeyDown}
      />

      <PayrollVariableNote />

      <div role="tabpanel" aria-label={`${segment} variable pay`}>
        {segment === 'Overtime' ? (
          <OvertimeTab
            data={overtimeQ.data}
            loading={overtimeQ.isLoading}
            errorText={errorText(overtimeQ.error, 'Could not load overtime.')}
            importing={importState.isLoading}
            onAdd={openAction}
            onImport={() => void runImport()}
            showToast={showToast}
          />
        ) : null}
        {segment === 'Bonus' ? (
          <BonusTab
            data={runsQ.data}
            loading={runsQ.isLoading}
            errorText={errorText(runsQ.error, 'Could not load bonus runs.')}
            onAdd={openAction}
            onEdit={(run) => setDialog({ kind: 'bonus', run })}
            showToast={showToast}
          />
        ) : null}
        {segment === 'Incentives' ? (
          <IncentivesTab
            data={incentiveQ.data}
            loading={incentiveQ.isLoading}
            errorText={errorText(incentiveQ.error, 'Could not load incentives.')}
            onAdd={openAction}
            showToast={showToast}
          />
        ) : null}
      </div>

      {dialog?.kind === 'overtime' ? (
        <AddOvertimeDialog payrollMonth={payrollMonth} onClose={() => setDialog(null)} showToast={showToast} />
      ) : null}
      {dialog?.kind === 'incentive' ? (
        <AddIncentiveDialog payrollMonth={payrollMonth} onClose={() => setDialog(null)} showToast={showToast} />
      ) : null}
      {dialog?.kind === 'bonus' ? (
        <BonusRunDialog
          payrollMonth={payrollMonth}
          run={dialog.run}
          onClose={() => setDialog(null)}
          showToast={showToast}
        />
      ) : null}
    </div>
  )
}

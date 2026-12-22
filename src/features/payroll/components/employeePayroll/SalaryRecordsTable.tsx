import { Clock, Eye, FileText, MoreVertical, Play, Wallet } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'

import type { EmployeeMonthRow } from '../../types/payslipRecords'
import { formatCurrency } from '../../utils/formatCurrency'
import { NEXT_STEP_LABEL } from '../../utils/payrollRecordState'
import { payrollTheadClass, payrollTrClass } from '../shared/payrollTableLayout'
import { EpfPill, SalaryPill, SlipPill } from './RecordPills'

export type RecordAction = 'breakdown' | 'payment' | 'history' | 'payslip' | 'process'

const MENU: Array<{ action: RecordAction; label: string; icon: typeof Eye }> = [
  { action: 'breakdown', label: 'Breakdown', icon: Eye },
  { action: 'payment', label: 'Payment', icon: Wallet },
  { action: 'history', label: 'History', icon: Clock },
  { action: 'payslip', label: 'Payslip', icon: FileText },
  { action: 'process', label: 'Process', icon: Play },
]

type Props = {
  rows: EmployeeMonthRow[]
  selected: Set<string>
  onToggle: (employeeId: string) => void
  onToggleAll: (checked: boolean) => void
  onAction: (row: EmployeeMonthRow, action: RecordAction) => void
  onNextStep: (row: EmployeeMonthRow) => void
  busyEmployeeId: string | null
}

const TH = 'px-3 py-3 text-[11px] font-semibold tracking-wide uppercase whitespace-nowrap'

export function SalaryRecordsTable({
  rows,
  selected,
  onToggle,
  onToggleAll,
  onAction,
  onNextStep,
  busyEmployeeId,
}: Props) {
  const allChecked = rows.length > 0 && rows.every((r) => selected.has(r.employeeId))
  const someChecked = rows.some((r) => selected.has(r.employeeId))

  return (
    <table className="w-full min-w-[1040px] table-fixed text-left text-sm">
      <colgroup>
        <col className="w-[44px]" />
        <col className="w-[20%]" />
        <col className="w-[8%]" />
        <col className="w-[11%]" />
        <col className="w-[11%]" />
        <col className="w-[11%]" />
        <col className="w-[11%]" />
        <col className="w-[8%]" />
        <col className="w-[20%]" />
      </colgroup>
      <thead className={payrollTheadClass}>
        <tr>
          <th className={TH}>
            <Checkbox
              aria-label="Select all employees"
              checked={allChecked ? true : someChecked ? 'indeterminate' : false}
              onCheckedChange={(value) => onToggleAll(value === true)}
            />
          </th>
          <th className={TH}>Employee</th>
          <th className={cn(TH, 'text-right')}>LOP days</th>
          <th className={cn(TH, 'text-right')}>Gross</th>
          <th className={cn(TH, 'text-right')}>Net</th>
          <th className={TH}>Slip</th>
          <th className={TH}>Salary</th>
          <th className={TH}>EPF</th>
          <th className={cn(TH, 'text-right')}>Next step</th>
        </tr>
      </thead>
      <tbody>
        {rows.length === 0 ? (
          <tr>
            <td colSpan={9} className="py-10 text-center text-hrms-text-secondary">
              No employees match your filters.
            </td>
          </tr>
        ) : (
          rows.map((row) => {
            const slip = row.payslip
            const gross = slip?.gross ?? 0
            const net = slip?.net ?? 0
            const step = row.nextStep
            return (
              <tr key={row.employeeId} className={payrollTrClass}>
                <td className="px-3 py-3 align-top">
                  <Checkbox
                    aria-label={`Select ${row.name}`}
                    checked={selected.has(row.employeeId)}
                    onCheckedChange={() => onToggle(row.employeeId)}
                  />
                </td>
                <td className="px-3 py-3">
                  <p className="truncate font-semibold text-hrms-navy">{row.name}</p>
                  <p className="truncate text-xs text-hrms-text-muted">
                    {row.employeeCode}
                    {row.department ? ` · ${row.department}` : ''}
                  </p>
                </td>
                <td className="px-3 py-3 text-right tabular-nums">
                  {slip ? slip.lopDays : row.suggestedLop.days > 0 ? (
                    <span className="text-hrms-text-muted" title="From approved leave">
                      {row.suggestedLop.days}
                    </span>
                  ) : (
                    '—'
                  )}
                </td>
                <td className="px-3 py-3 text-right tabular-nums">{formatCurrency(gross)}</td>
                <td className="px-3 py-3 text-right font-semibold tabular-nums text-hrms-navy">
                  {formatCurrency(net)}
                  {row.draft ? (
                    <span className="block text-[11px] font-normal text-amber-700">
                      Draft {formatCurrency(row.draft.net)}
                    </span>
                  ) : null}
                </td>
                <td className="px-3 py-3">
                  <SlipPill state={row.slipState} />
                </td>
                <td className="px-3 py-3">
                  {slip ? (
                    <SalaryPill state={row.salaryState} amountPaid={slip.amountPaid} />
                  ) : (
                    <SalaryPill state="PENDING" />
                  )}
                </td>
                <td className="px-3 py-3">
                  <EpfPill status={slip?.epfStatus} />
                </td>
                <td className="px-3 py-3">
                  <div className="flex items-center justify-end gap-2">
                    {step === 'DONE' ? (
                      <span className="text-xs font-medium text-hrms-success">All done</span>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        variant={step === 'PROCESS' || step === 'REVISE' ? 'default' : 'outline'}
                        disabled={busyEmployeeId === row.employeeId}
                        onClick={() => onNextStep(row)}
                      >
                        {NEXT_STEP_LABEL[step]}
                      </Button>
                    )}
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          type="button"
                          size="icon"
                          variant="outline"
                          className="h-8 w-8 shrink-0"
                          aria-label={`Actions for ${row.name}`}
                        >
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-44">
                        {MENU.map(({ action, label, icon: Icon }) => (
                          <DropdownMenuItem key={action} onSelect={() => onAction(row, action)}>
                            <Icon className="mr-2 h-4 w-4 text-hrms-text-muted" aria-hidden />
                            {label}
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </td>
              </tr>
            )
          })
        )}
      </tbody>
    </table>
  )
}

/**
 * Employee payroll workspace: month summary, payroll flow, salary records and the
 * Process / Breakdown / Payment / History / Payslip dialogs.
 */

import { ChevronDown } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { getApiErrorMessage } from '@/services/api/errors'

import {
  useBulkUpdatePayslipStatusMutation,
  useGenerateEmployeePayslipMutation,
  useGetEmployeePayrollMonthQuery,
  useSendPayslipToEmployeeMutation,
  useUpdatePayslipStatusMutation,
} from '../../api/payrollApi'
import { usePayroll } from '../../hooks/usePayroll'
import { usePayrollToast } from '../../hooks/usePayrollToast'
import type { EmployeeMonthRow } from '../../types/payslipRecords'
import { downloadBlob } from '../../utils/downloadBlob'
import {
  employeePayrollCsv,
  filterRecords,
  monthLabel,
  RECORD_STATUS_FILTERS,
  recordFilterFromPaymentStatus,
  type RecordStatusFilter,
} from '../../utils/payrollRecordState'
import { PAYROLL_STATUS_QUERY_KEY } from '../../utils/payrollStatusQuery'
import { PayrollTableFilters } from '../shared/PayrollTableFilters'
import { BreakdownDialog } from './BreakdownDialog'
import { PaymentDialog } from './PaymentDialog'
import { PayrollFlowStrip, PayrollSummaryRow } from './PayrollMonthOverview'
import { PayslipPreviewDialog } from './PayslipPreviewDialog'
import { ProcessSalaryDialog } from './ProcessSalaryDialog'
import { SalaryHistoryDialog } from './SalaryHistoryDialog'
import { SalaryRecordsTable, type RecordAction } from './SalaryRecordsTable'

type ActiveDialog =
  | { kind: Exclude<RecordAction, 'payslip'>; employeeId: string }
  | { kind: 'payslip'; employeeId: string; payslipId: string }

export function EmployeePayrollTab() {
  const { payrollMonth, structures } = usePayroll()
  const { showToast } = usePayrollToast()
  const [searchParams] = useSearchParams()
  const [year, month] = useMemo(() => {
    const [y, m] = payrollMonth.split('-').map(Number)
    return [y, m] as const
  }, [payrollMonth])

  const query = useGetEmployeePayrollMonthQuery({ year, month })
  const rows = useMemo(() => query.data?.items ?? [], [query.data])
  const summary = query.data?.summary

  const [search, setSearch] = useState('')
  const [department, setDepartment] = useState('all')
  const [status, setStatus] = useState<RecordStatusFilter>(() =>
    recordFilterFromPaymentStatus(searchParams.get(PAYROLL_STATUS_QUERY_KEY)),
  )
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [active, setActive] = useState<ActiveDialog | null>(null)
  const [busyEmployeeId, setBusyEmployeeId] = useState<string | null>(null)

  const [generate] = useGenerateEmployeePayslipMutation()
  const [updateStatus] = useUpdatePayslipStatusMutation()
  const [bulkStatus, bulkState] = useBulkUpdatePayslipStatusMutation()
  const [sendSlip] = useSendPayslipToEmployeeMutation()
  const [bulkBusy, setBulkBusy] = useState(false)

  const departments = useMemo(
    () => [...new Set(rows.map((r) => r.department).filter(Boolean) as string[])].sort(),
    [rows],
  )
  const visible = useMemo(
    () => filterRecords(rows, { search, department, status }),
    [rows, search, department, status],
  )
  const selectedRows = rows.filter((r) => selected.has(r.employeeId))
  const monthShort = monthLabel(year, month, true)

  const activeRow = active ? rows.find((r) => r.employeeId === active.employeeId) ?? null : null
  const activeStructure = activeRow
    ? structures.find((s) => s.employeeId === activeRow.employeeId)
    : undefined

  function open(row: EmployeeMonthRow, kind: RecordAction) {
    if (kind === 'payslip') {
      if (!row.payslip) {
        showToast('Salary slip not generated for this month. Use Process first.')
        return
      }
      setActive({ kind, employeeId: row.employeeId, payslipId: row.payslip.id })
      return
    }
    setActive({ kind, employeeId: row.employeeId })
  }

  async function nextStep(row: EmployeeMonthRow) {
    switch (row.nextStep) {
      case 'PROCESS':
        open(row, 'process')
        return
      case 'REVISE':
        open(row, row.draft ? 'payslip' : 'process')
        return
      case 'PAY':
      case 'PAY_BALANCE':
        open(row, 'payment')
        return
      case 'EPF':
        if (!row.payslip) return
        setBusyEmployeeId(row.employeeId)
        try {
          await updateStatus({ id: row.payslip.id, epfStatus: 'SENT' }).unwrap()
          showToast(`EPF marked sent for ${row.name}.`)
        } catch (error) {
          showToast(getApiErrorMessage(error, 'Could not mark EPF sent.'))
        } finally {
          setBusyEmployeeId(null)
        }
        return
      case 'NO_STRUCTURE':
        showToast('Set a salary structure for this employee under Salary Structures.')
        return
      default:
        return
    }
  }

  async function bulkGenerate() {
    const targets = selectedRows.filter((r) => r.nextStep === 'PROCESS' && r.structure)
    if (targets.length === 0) {
      showToast('Select employees whose slip is not generated yet.')
      return
    }
    setBulkBusy(true)
    let done = 0
    for (const row of targets) {
      try {
        await generate({ employeeId: row.employeeId, year, month, lopDays: row.suggestedLop.days }).unwrap()
        done += 1
      } catch (error) {
        showToast(getApiErrorMessage(error, `Could not generate the slip for ${row.name}.`))
      }
    }
    setBulkBusy(false)
    showToast(`${done} slip(s) generated with LOP from approved leave.`)
  }

  async function bulkUpdate(kind: 'salary' | 'epf') {
    const ids = selectedRows
      .filter((r) =>
        kind === 'salary'
          ? r.payslip && r.salaryState !== 'PAID' && r.salaryState !== 'OVERPAID'
          : r.payslip?.epfStatus === 'PENDING',
      )
      .map((r) => r.payslip!.id)
    if (ids.length === 0) {
      showToast(kind === 'salary' ? 'No selected slips are waiting for payment.' : 'No selected slips have EPF pending.')
      return
    }
    try {
      await bulkStatus(
        kind === 'salary'
          ? { payslipIds: ids, salaryPaymentStatus: 'SENT' }
          : { payslipIds: ids, epfStatus: 'SENT' },
      ).unwrap()
      showToast(kind === 'salary' ? `${ids.length} salary payment(s) recorded by NEFT.` : `EPF marked sent for ${ids.length}.`)
    } catch (error) {
      showToast(getApiErrorMessage(error, 'Bulk update failed.'))
    }
  }

  async function bulkSend() {
    const ids = selectedRows.filter((r) => r.payslip).map((r) => r.payslip!.id)
    if (ids.length === 0) {
      showToast('Select employees with a generated slip.')
      return
    }
    setBulkBusy(true)
    let emailed = 0
    for (const id of ids) {
      try {
        const result = await sendSlip(id).unwrap()
        if (result.emailed) emailed += 1
      } catch (error) {
        showToast(getApiErrorMessage(error, 'Could not send a payslip.'))
      }
    }
    setBulkBusy(false)
    showToast(`${ids.length} employee(s) notified · ${emailed} by email.`)
  }

  function exportRows(list: EmployeeMonthRow[]) {
    const blob = new Blob([employeePayrollCsv(list)], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, `employee-payroll-${payrollMonth}.csv`)
  }

  const busy = bulkBusy || bulkState.isLoading

  return (
    <div className="flex flex-col gap-4">
      {summary ? (
        <>
          <PayrollSummaryRow summary={summary} monthShort={monthShort} />
          <PayrollFlowStrip summary={summary} rows={rows} monthShort={monthShort} />
        </>
      ) : null}

      <Card>
        <CardHeader className="gap-3 border-b border-hrms-border pb-4">
          <div>
            <CardTitle className="text-base font-semibold text-hrms-navy">Salary records</CardTitle>
            <CardDescription>
              Amounts and statuses come from generated slips for {monthLabel(year, month)}.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <PayrollTableFilters
              className="min-w-0 flex-1"
              searchId="payroll-search"
              searchLabel="Search employees"
              searchPlaceholder="Name or employee code"
              searchValue={search}
              onSearchChange={setSearch}
              statusId="payroll-status"
              statusValue={status}
              statusOptions={RECORD_STATUS_FILTERS.map((o) => ({ value: o.value, label: o.label }))}
              onStatusChange={(value) => setStatus(value as RecordStatusFilter)}
              extraSelectId="payroll-department"
              extraSelectLabel="Department"
              extraSelectValue={department}
              extraSelectOptions={[
                { value: 'all', label: 'All departments' },
                ...departments.map((d) => ({ value: d, label: d })),
              ]}
              onExtraSelectChange={setDepartment}
              showing={visible.length}
              total={rows.length}
            />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button type="button" variant="outline" className="gap-1.5" disabled={busy}>
                  Bulk actions{selected.size ? ` (${selected.size})` : ''}
                  <ChevronDown className="h-4 w-4" aria-hidden />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuItem disabled={!selected.size} onSelect={() => void bulkGenerate()}>
                  Generate slips
                </DropdownMenuItem>
                <DropdownMenuItem disabled={!selected.size} onSelect={() => void bulkUpdate('salary')}>
                  Mark salary paid
                </DropdownMenuItem>
                <DropdownMenuItem disabled={!selected.size} onSelect={() => void bulkUpdate('epf')}>
                  Mark EPF sent
                </DropdownMenuItem>
                <DropdownMenuItem disabled={!selected.size} onSelect={() => void bulkSend()}>
                  Send payslips to employees
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={() => exportRows(selected.size ? selectedRows : visible)}
                >
                  Export {selected.size ? 'selected' : 'shown'} to Excel
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto p-0">
          {query.isLoading ? (
            <p className="px-6 py-10 text-center text-hrms-text-secondary">Loading salary records…</p>
          ) : query.isError ? (
            <p className="px-6 py-10 text-center text-rose-600">
              {getApiErrorMessage(query.error, 'Could not load salary records.')}
            </p>
          ) : (
            <SalaryRecordsTable
              rows={visible}
              selected={selected}
              busyEmployeeId={busyEmployeeId}
              onToggle={(id) =>
                setSelected((prev) => {
                  const next = new Set(prev)
                  if (next.has(id)) next.delete(id)
                  else next.add(id)
                  return next
                })
              }
              onToggleAll={(checked) =>
                setSelected(checked ? new Set(visible.map((r) => r.employeeId)) : new Set())
              }
              onAction={open}
              onNextStep={(row) => void nextStep(row)}
            />
          )}
        </CardContent>
      </Card>

      {active && activeRow && active.kind === 'process' ? (
        <ProcessSalaryDialog
          row={activeRow}
          year={year}
          month={month}
          structure={activeStructure}
          onClose={() => setActive(null)}
          onOpenPayment={() => setActive({ kind: 'payment', employeeId: activeRow.employeeId })}
          onOpenPayslip={() => {
            const id = activeRow.payslip?.id
            if (id) setActive({ kind: 'payslip', employeeId: activeRow.employeeId, payslipId: id })
            else setActive(null)
          }}
          showToast={showToast}
        />
      ) : null}
      {active && activeRow && active.kind === 'breakdown' ? (
        <BreakdownDialog
          row={activeRow}
          year={year}
          month={month}
          structure={activeStructure}
          onClose={() => setActive(null)}
        />
      ) : null}
      {active && activeRow && active.kind === 'payment' ? (
        <PaymentDialog
          row={activeRow}
          year={year}
          month={month}
          onClose={() => setActive(null)}
          showToast={showToast}
        />
      ) : null}
      {active && activeRow && active.kind === 'history' ? (
        <SalaryHistoryDialog
          row={activeRow}
          onClose={() => setActive(null)}
          onViewPayslip={(payslipId) =>
            setActive({ kind: 'payslip', employeeId: activeRow.employeeId, payslipId })
          }
        />
      ) : null}
      {active && active.kind === 'payslip' ? (
        <PayslipPreviewDialog
          payslipId={active.payslipId}
          onClose={() => setActive(null)}
          onEditDetails={
            activeRow?.payslip?.id === active.payslipId
              ? () => setActive({ kind: 'process', employeeId: active.employeeId })
              : undefined
          }
          showToast={showToast}
        />
      ) : null}
    </div>
  )
}

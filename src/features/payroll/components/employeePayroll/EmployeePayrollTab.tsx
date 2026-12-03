/**
 * Employee salary record workspace: table with action buttons + month-wise live panels.
 */

import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { MoreVertical } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { MonthPicker } from '@/components/ui/month-picker'
import { cn } from '@/lib/utils'
import { getApiErrorMessage } from '@/services/api/errors'

import {
  useDownloadPayslipPdfMutation,
  useGetPayslipQuery,
  useListPayslipsQuery,
  useUpdatePayslipStatusMutation,
} from '../../api/payrollApi'
import { PAYROLL_GENERATE_SWAGGER_PENDING } from '../../constants/payrollSwaggerPending'
import { PAYROLL_DEPARTMENTS } from '../../constants/departments'
import { PAYMENT_STATUSES } from '../../constants/paymentStatuses'
import {
  SALARY_COMPONENT_IDS,
  SALARY_COMPONENT_LABELS,
} from '../../constants/salaryComponents'
import { usePayroll } from '../../hooks/usePayroll'
import { usePayrollFilters } from '../../hooks/usePayrollFilters'
import { usePayrollToast } from '../../hooks/usePayrollToast'
import type { EmployeeWithComputed, PaymentStatus } from '../../types/payroll'
import { computePayrollFields } from '../../utils/calculatePayroll'
import { downloadBlob } from '../../utils/downloadBlob'
import { formatCurrency } from '../../utils/formatCurrency'
import { formatDate } from '../../utils/formatDate'
import { formatMonth } from '../../utils/formatMonth'
import { PAYROLL_STATUS_QUERY_KEY, parsePayrollStatusParam } from '../../utils/payrollStatusQuery'
import {
  PayrollDialogBody,
  PayrollDialogCloseButton,
  PayrollDialogContent,
  PayrollDialogHeader,
  PayrollDialogOverlay,
  PayrollDialogPortal,
  PayrollDialogRoot,
} from '../shared/PayrollDialog'
import { PayrollTabHeader } from '../shared/PayrollTabHeader'
import { PayrollTableFilters } from '../shared/PayrollTableFilters'
import { payrollThClass, payrollTheadClass, payrollTrClass } from '../shared/payrollTableLayout'
import { StatusPill } from '../StatusPill'

type PanelAction = 'breakdown' | 'payment' | 'history' | 'payslip' | 'process'

const ACTION_ITEMS: Array<{ action: PanelAction; label: string }> = [
  { action: 'breakdown', label: 'Breakdown' },
  { action: 'payment', label: 'Payment' },
  { action: 'history', label: 'History' },
  { action: 'payslip', label: 'Payslip' },
  { action: 'process', label: 'Process' },
]

type PayslipRow = {
  id: string
  year: number
  month: number
  cycleDay: number
  workingDays?: string | number
  payableDays?: string | number
  lopDays?: string | number
  gross: string | number
  net: string | number
  salaryPaymentStatus: string
  epfStatus: string
  esiStatus: string
  salarySentAt?: string | null
  earnings?: Array<{ code?: string; name?: string; amount?: number }>
  deductions?: Array<{ code?: string; name?: string; amount?: number }>
  employeeId?: string
}

function prettyStatus(value: string) {
  return value.replace(/_/g, ' ')
}

function salaryToPill(status: string): PaymentStatus {
  return status === 'SENT' ? 'Paid' : 'Pending'
}

export function EmployeePayrollTab() {
  const { employees, payrollMonth, setPayrollMonth, structures, reload, markAsPaid } = usePayroll()
  const [searchParams, setSearchParams] = useSearchParams()
  const urlStatus = useMemo(
    () => parsePayrollStatusParam(searchParams.get(PAYROLL_STATUS_QUERY_KEY)),
    [searchParams],
  )
  const filters = usePayrollFilters({ employees, initialStatus: urlStatus })
  const { showToast } = usePayrollToast()

  useEffect(() => {
    const parsed = parsePayrollStatusParam(searchParams.get(PAYROLL_STATUS_QUERY_KEY))
    if (!parsed) return
    filters.setStatusFilter(parsed)
    filters.setStatusCardFilter(null)
  }, [searchParams, filters.setStatusCardFilter, filters.setStatusFilter])

  function onPayrollStatusFilterChange(value: string) {
    const nextStatus = value as PaymentStatus | 'all'
    filters.setStatusFilter(nextStatus)
    filters.setStatusCardFilter(null)
    const next = new URLSearchParams(searchParams)
    if (nextStatus === 'all') {
      next.delete(PAYROLL_STATUS_QUERY_KEY)
    } else {
      next.set(PAYROLL_STATUS_QUERY_KEY, nextStatus)
    }
    setSearchParams(next, { replace: true })
  }
  const [year, month] = useMemo(() => {
    const [y, m] = payrollMonth.split('-').map(Number)
    return [y, m] as const
  }, [payrollMonth])

  const monthPayslipsQuery = useListPayslipsQuery({ year, month, page: 1, limit: 200 })
  const monthPayslips = useMemo(
    () => (monthPayslipsQuery.data?.items as PayslipRow[] | undefined) ?? [],
    [monthPayslipsQuery.data],
  )
  const payslipByEmployee = useMemo(() => {
    const map = new Map<string, PayslipRow>()
    for (const row of monthPayslips) {
      const employeeId = String(row.employeeId ?? (row as { employee?: { id?: string } }).employee?.id ?? '')
      if (employeeId) map.set(employeeId, row)
    }
    return map
  }, [monthPayslips])

  const [active, setActive] = useState<{ employeeId: string; action: PanelAction } | null>(null)
  const activeEmployee = employees.find((e) => e.id === active?.employeeId) ?? null
  const structure = activeEmployee
    ? structures.find((s) => s.employeeId === activeEmployee.id)
    : undefined

  return (
    <div className="flex flex-col gap-4">
      <PayrollTabHeader
        title="Employee payroll"
        payrollMonth={payrollMonth}
        subtitle="Maintain salary records per employee. Use the row menu for Breakdown, Payment, History, Payslip, or Process."
      />

      <Card>
        <CardHeader className="gap-3 border-b border-hrms-border pb-4">
          <div>
            <CardTitle className="text-base font-semibold text-hrms-navy">Salary records</CardTitle>
            <CardDescription>
              Amounts and statuses below come from generated slips for {formatMonth(payrollMonth)}.
            </CardDescription>
          </div>
          <PayrollTableFilters
            searchId="payroll-search"
            searchLabel="Search employees"
            searchPlaceholder="Name or employee code"
            searchValue={filters.searchQuery}
            onSearchChange={filters.setSearchQuery}
            extraSelectId="payroll-department"
            extraSelectLabel="Department"
            extraSelectValue={filters.department}
            extraSelectOptions={[
              { value: 'all', label: 'All departments' },
              ...PAYROLL_DEPARTMENTS.map((item) => ({ value: item, label: item })),
            ]}
            onExtraSelectChange={filters.setDepartment}
            statusId="payroll-status"
            statusValue={filters.statusFilter}
            statusOptions={[
              { value: 'all', label: 'All statuses' },
              ...PAYMENT_STATUSES.map((status) => ({ value: status, label: status })),
            ]}
            onStatusChange={onPayrollStatusFilterChange}
            showing={filters.filteredEmployees.length}
            total={employees.length}
          />
        </CardHeader>
        <CardContent className="overflow-x-auto p-0">
          <table className="w-full min-w-[1100px] table-fixed text-left text-sm">
            <thead className={payrollTheadClass}>
              <tr>
                {['Employee Code', 'Name', 'Department', 'Gross', 'Net', 'Salary', 'EPF', 'Actions'].map(
                  (heading) => (
                    <th
                      key={heading}
                      className={payrollThClass(
                        heading === 'Gross' || heading === 'Net' ? 'money' : 'text',
                      )}
                    >
                      {heading}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {filters.filteredEmployees.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-hrms-text-secondary">
                    No employees match your filters.
                  </td>
                </tr>
              ) : (
                filters.filteredEmployees.map((employee) => {
                  const slip = payslipByEmployee.get(employee.id)
                  const gross = slip ? Number(slip.gross) : employee.gross
                  const net = slip ? Number(slip.net) : employee.netPay
                  const salaryStatus = slip ? salaryToPill(slip.salaryPaymentStatus) : 'Pending'
                  return (
                    <tr key={employee.id} className={payrollTrClass}>
                      <td className="px-4 py-3 font-mono text-hrms-text-secondary whitespace-nowrap">
                        {employee.employeeCode || employee.id}
                      </td>
                      <td className="px-4 py-3 font-medium text-hrms-navy whitespace-nowrap">
                        {employee.name}
                      </td>
                      <td className="px-4 py-3 text-hrms-text-secondary whitespace-nowrap">
                        {employee.department}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap">
                        {formatCurrency(gross)}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums text-hrms-navy whitespace-nowrap">
                        {formatCurrency(net)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <StatusPill status={salaryStatus} />
                      </td>
                      <td className="px-4 py-3 text-xs uppercase text-hrms-text-secondary whitespace-nowrap">
                        {slip ? prettyStatus(slip.epfStatus) : '—'}
                      </td>
                      <td className="px-4 py-3">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              type="button"
                              size="icon"
                              variant="outline"
                              className="h-8 w-8"
                              aria-label={`Actions for ${employee.name}`}
                            >
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-44">
                            {ACTION_ITEMS.map(({ action, label }) => (
                              <DropdownMenuItem
                                key={action}
                                onSelect={() => setActive({ employeeId: employee.id, action })}
                              >
                                {label}
                              </DropdownMenuItem>
                            ))}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {active && activeEmployee ? (
        <EmployeeRecordPanel
          employee={activeEmployee}
          action={active.action}
          payrollMonth={payrollMonth}
          onPayrollMonthChange={setPayrollMonth}
          structureCycleDay={structure?.defaultPayCycleDay ?? 20}
          monthSlip={payslipByEmployee.get(activeEmployee.id) ?? null}
          onClose={() => setActive(null)}
          onChanged={() => {
            reload()
            void monthPayslipsQuery.refetch()
          }}
          markAsPaid={markAsPaid}
          showToast={showToast}
        />
      ) : null}
    </div>
  )
}

type PanelProps = {
  employee: EmployeeWithComputed
  action: PanelAction
  payrollMonth: string
  onPayrollMonthChange: (value: string) => void
  structureCycleDay: 10 | 20
  monthSlip: PayslipRow | null
  onClose: () => void
  onChanged: () => void
  markAsPaid: (id: string) => void
  showToast: (message: string) => void
}

function EmployeeRecordPanel({
  employee,
  action,
  payrollMonth,
  onPayrollMonthChange,
  structureCycleDay,
  monthSlip,
  onClose,
  onChanged,
  markAsPaid,
  showToast,
}: PanelProps) {
  const [year, month] = useMemo(() => {
    const [y, m] = payrollMonth.split('-').map(Number)
    return [y, m] as const
  }, [payrollMonth])

  const detailQuery = useGetPayslipQuery(monthSlip?.id ?? '', { skip: !monthSlip?.id })
  const historyQuery = useListPayslipsQuery({
    employeeId: employee.id,
    page: 1,
    limit: 36,
  })
  const payslipDetail = (detailQuery.data as PayslipRow | undefined) ?? monthSlip

  const titleByAction: Record<PanelAction, string> = {
    breakdown: 'Salary breakdown',
    payment: 'Payment info',
    history: 'Salary history',
    payslip: 'Payslip',
    process: 'Process salary',
  }

  return (
    <PayrollDialogRoot open onOpenChange={(open) => { if (!open) onClose() }}>
      <PayrollDialogPortal>
        <PayrollDialogOverlay />
        <PayrollDialogContent size="md" className="flex max-h-[min(90vh,760px)] flex-col p-0">
          <PayrollDialogHeader
            title={`${titleByAction[action]} · ${employee.name}`}
            description={`${employee.employeeCode || employee.id} · ${formatMonth(payrollMonth)}`}
          />
          <div className="flex shrink-0 items-center gap-2 border-b border-hrms-border px-6 py-3">
            <Label htmlFor="record-month" className="text-xs text-hrms-text-secondary">
              Month
            </Label>
            <div className="w-[200px]">
              <MonthPicker
                id="record-month"
                value={payrollMonth}
                onChange={onPayrollMonthChange}
                placeholder="Payroll month"
              />
            </div>
          </div>
          <PayrollDialogBody>
            {action === 'breakdown' ? (
              <BreakdownPanel
                payslip={payslipDetail}
                loading={detailQuery.isFetching && !payslipDetail}
              />
            ) : null}
            {action === 'payment' ? (
              <PaymentPanel
                payslip={payslipDetail}
                loading={detailQuery.isFetching && !payslipDetail}
              />
            ) : null}
            {action === 'history' ? (
              <HistoryPanel
                items={(historyQuery.data?.items as PayslipRow[] | undefined) ?? []}
                loading={historyQuery.isLoading}
                error={historyQuery.isError}
              />
            ) : null}
            {action === 'payslip' ? (
              <PayslipPanel
                employee={employee}
                payslip={payslipDetail}
                payrollMonth={payrollMonth}
                showToast={showToast}
              />
            ) : null}
            {action === 'process' ? (
              <ProcessPanel
                employee={employee}
                year={year}
                month={month}
                structureCycleDay={structureCycleDay}
                payslip={payslipDetail}
                onChanged={onChanged}
                markAsPaid={markAsPaid}
                showToast={showToast}
              />
            ) : null}
          </PayrollDialogBody>
          <PayrollDialogCloseButton />
        </PayrollDialogContent>
      </PayrollDialogPortal>
    </PayrollDialogRoot>
  )
}

function BreakdownPanel({
  payslip,
  loading,
}: {
  payslip: PayslipRow | null
  loading: boolean
}) {
  if (loading) return <p className="text-sm text-hrms-text-secondary">Loading breakdown…</p>
  if (!payslip) {
    return (
      <p className="rounded-lg bg-hrms-muted-bg px-3 py-2 text-sm text-hrms-text-secondary">
        Salary slip not generated for this month. Use Process to generate it with LOP and adjustments.
      </p>
    )
  }
  const earnings = payslip.earnings ?? []
  const deductions = payslip.deductions ?? []
  return (
    <div className="space-y-4 text-sm">
      <div className="grid gap-3 sm:grid-cols-3">
        <Metric label="Gross" value={formatCurrency(Number(payslip.gross))} />
        <Metric
          label="Deductions"
          value={formatCurrency(deductions.reduce((s, d) => s + Number(d.amount ?? 0), 0))}
        />
        <Metric label="Net pay" value={formatCurrency(Number(payslip.net))} emphasize />
      </div>
      <p className="text-xs text-hrms-text-muted">
        LOP {Number(payslip.lopDays ?? 0)} day(s) · Payable {Number(payslip.payableDays ?? 0)} /{' '}
        {Number(payslip.workingDays ?? 30)} working days
      </p>
      <LineBlock title="Earnings" rows={earnings} />
      <LineBlock title="Deductions" rows={deductions} />
    </div>
  )
}

function PaymentPanel({
  payslip,
  loading,
}: {
  payslip: PayslipRow | null
  loading: boolean
}) {
  if (loading) return <p className="text-sm text-hrms-text-secondary">Loading payment info…</p>
  if (!payslip) {
    return (
      <p className="rounded-lg bg-hrms-muted-bg px-3 py-2 text-sm text-hrms-text-secondary">
        No payment record for this month until a salary slip is generated.
      </p>
    )
  }
  return (
    <dl className="grid gap-3 text-sm sm:grid-cols-2">
      <Field label="Salary status" value={prettyStatus(payslip.salaryPaymentStatus)} />
      <Field
        label="Paid on"
        value={
          payslip.salarySentAt ? formatDate(String(payslip.salarySentAt).slice(0, 10)) : '—'
        }
      />
      <Field label="EPF status" value={prettyStatus(payslip.epfStatus)} />
      <Field label="ESI status" value={prettyStatus(payslip.esiStatus)} />
      <Field label="Gross" value={formatCurrency(Number(payslip.gross))} />
      <Field label="Net pay" value={formatCurrency(Number(payslip.net))} />
    </dl>
  )
}

function HistoryPanel({
  items,
  loading,
  error,
}: {
  items: PayslipRow[]
  loading: boolean
  error: boolean
}) {
  if (loading) return <p className="text-sm text-hrms-text-secondary">Loading history…</p>
  if (error) return <p className="text-sm text-rose-600">Could not load salary history.</p>
  if (items.length === 0) {
    return (
      <p className="rounded-lg bg-hrms-muted-bg px-3 py-2 text-sm text-hrms-text-secondary">
        No previous salary slips for this employee.
      </p>
    )
  }
  return (
    <ul className="space-y-3 text-sm">
      {items.map((item) => (
        <li key={item.id} className="rounded-xl border border-hrms-border px-4 py-3">
          <div className="flex items-center justify-between gap-3">
            <span className="font-semibold text-hrms-navy">
              {String(item.month).padStart(2, '0')}/{item.year}
            </span>
            <StatusPill status={salaryToPill(item.salaryPaymentStatus)} />
          </div>
          <p className="mt-1 text-hrms-text-secondary">
            Net {formatCurrency(Number(item.net))}
            {item.salarySentAt
              ? ` · Paid ${formatDate(String(item.salarySentAt).slice(0, 10))}`
              : ''}
          </p>
          <p className="mt-1 text-xs text-hrms-text-muted">
            EPF {prettyStatus(item.epfStatus)} · ESI {prettyStatus(item.esiStatus)} · LOP{' '}
            {Number(item.lopDays ?? 0)}
          </p>
        </li>
      ))}
    </ul>
  )
}

function PayslipPanel({
  employee,
  payslip,
  payrollMonth,
  showToast,
}: {
  employee: EmployeeWithComputed
  payslip: PayslipRow | null
  payrollMonth: string
  showToast: (message: string) => void
}) {
  const [downloadPdf, downloadState] = useDownloadPayslipPdfMutation()
  if (!payslip) {
    return (
      <p className="rounded-lg border border-dashed border-hrms-border px-4 py-8 text-center text-sm text-hrms-text-secondary">
        Salary slip not generated for {formatMonth(payrollMonth)}.
      </p>
    )
  }
  return (
    <div className="space-y-4">
      <div className="rounded-xl bg-gradient-to-br from-hrms-lavender/40 via-white to-white p-5">
        <p className="text-xs font-semibold text-hrms-navy">{formatMonth(payrollMonth)}</p>
        <p className="mt-2 text-base font-semibold text-hrms-navy">{employee.name}</p>
        <p className="font-mono text-sm text-hrms-text-muted">{employee.employeeCode}</p>
        <p className="mt-4 text-3xl font-bold tabular-nums text-hrms-primary">
          {formatCurrency(Number(payslip.net))}
        </p>
        <p className="mt-1 text-sm text-hrms-text-secondary">
          Gross {formatCurrency(Number(payslip.gross))} · Salary{' '}
          {prettyStatus(payslip.salaryPaymentStatus)}
        </p>
      </div>
      <div className="flex justify-end">
        <Button
          type="button"
          variant="outline"
          disabled={downloadState.isLoading}
          onClick={() => {
            void (async () => {
              try {
                const file = await downloadPdf(payslip.id).unwrap()
                downloadBlob(file.blob, file.fileName)
                showToast('Payslip PDF downloaded.')
              } catch (error) {
                showToast(getApiErrorMessage(error, 'Could not download PDF.'))
              }
            })()
          }}
        >
          {downloadState.isLoading ? 'Downloading…' : 'Download PDF'}
        </Button>
      </div>
    </div>
  )
}

function round2(n: number) {
  return Math.round((n + Number.EPSILON) * 100) / 100
}

function ProcessPanel({
  employee,
  year,
  month,
  structureCycleDay,
  payslip,
  onChanged,
  markAsPaid,
  showToast,
}: {
  employee: EmployeeWithComputed
  year: number
  month: number
  structureCycleDay: 10 | 20
  payslip: PayslipRow | null
  onChanged: () => void
  markAsPaid: (id: string) => void
  showToast: (message: string) => void
}) {
  const { structures, settings } = usePayroll()
  const structure = structures.find((item) => item.employeeId === employee.id)
  const [lopDays, setLopDays] = useState(String(Number(payslip?.lopDays ?? 0)))
  const [overtimeAmount, setOvertimeAmount] = useState('0')
  const [otherEarning, setOtherEarning] = useState('0')
  const [otherDeduction, setOtherDeduction] = useState('0')
  const [updateStatus, updateState] = useUpdatePayslipStatusMutation()

  const preview = useMemo(() => {
    const workingDays = 30
    const lop = Math.max(0, Number(lopDays) || 0)
    const payableDays = Math.max(0, workingDays - lop)
    const factor = workingDays > 0 ? Math.min(1, payableDays / workingDays) : 0

    const componentValues = structure?.componentValues ?? {
      basic: 0,
      hra: 0,
      conveyance: 0,
      special: 0,
      other: 0,
    }

    const earnings = SALARY_COMPONENT_IDS.map((id) => {
      const full = Number(componentValues[id] ?? 0)
      const payable = round2(full * factor)
      return {
        id,
        label: SALARY_COMPONENT_LABELS[id],
        full,
        payable,
        deducted: round2(full - payable),
      }
    }).filter((row) => row.full > 0 || row.payable > 0)

    const structureGrossFull = round2(earnings.reduce((s, row) => s + row.full, 0))
    const structureGrossPayable = round2(earnings.reduce((s, row) => s + row.payable, 0))
    const lopDeduction = round2(structureGrossFull - structureGrossPayable)

    const ot = Math.max(0, Number(overtimeAmount) || 0)
    const earnExtra = Math.max(0, Number(otherEarning) || 0)
    const dedExtra = Math.max(0, Number(otherDeduction) || 0)

    // Mirror server statutory scaling: PF/ESI/PT against payable structure components.
    const payrollMonth = `${year}-${String(month).padStart(2, '0')}`
    let employeePf = 0
    let employeeEsi = 0
    let professionalTax = 0
    if (structure) {
      const computed = computePayrollFields(
        { ...employee, unpaidLeaveDays: 0 },
        settings,
        structure,
        payrollMonth,
      )
      employeePf = round2(computed.employeePf * factor)
      employeeEsi = round2(computed.employeeEsi * factor)
      professionalTax = round2(computed.professionalTax * factor)
    }

    const deductions = [
      ...(lop > 0
        ? [{ label: `LOP deduction (${lop} day${lop === 1 ? '' : 's'})`, amount: lopDeduction }]
        : []),
      ...(employeePf > 0 ? [{ label: 'Employee PF', amount: employeePf }] : []),
      ...(employeeEsi > 0 ? [{ label: 'Employee ESI', amount: employeeEsi }] : []),
      ...(professionalTax > 0 ? [{ label: 'Professional tax', amount: professionalTax }] : []),
      ...(dedExtra > 0 ? [{ label: 'Other deduction', amount: dedExtra }] : []),
    ]

    const gross = round2(structureGrossPayable + ot + earnExtra)
    const totalDeductions = round2(
      employeePf + employeeEsi + professionalTax + dedExtra,
    )
    // LOP is already reflected in payable earnings (not double-counted in net).
    const net = round2(gross - totalDeductions)

    return {
      workingDays,
      lop,
      payableDays,
      factor,
      earnings,
      structureGrossFull,
      structureGrossPayable,
      lopDeduction,
      ot,
      earnExtra,
      deductions,
      gross,
      totalDeductions,
      net,
      hasStructure: Boolean(structure),
    }
  }, [
    employee,
    lopDays,
    month,
    otherDeduction,
    otherEarning,
    overtimeAmount,
    settings,
    structure,
    year,
  ])

  async function runGenerate(_opts: { markSalarySent?: boolean; markEpfSent?: boolean }) {
    // swagger-pending: POST /payroll/payslips/generate — not in .tmp-swagger-live.js
    showToast(PAYROLL_GENERATE_SWAGGER_PENDING)
  }

  return (
    <div className="space-y-4 text-sm">
      <p className="rounded-lg bg-hrms-page px-3 py-2 text-hrms-text-secondary">
        Pay cycle from salary structure (day {structureCycleDay}). Amounts below update as you
        change LOP and adjustments (30-day month).
      </p>

      {!preview.hasStructure ? (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-amber-900">
          No active salary structure for this employee. Add one under Salary Structures before
          processing.
        </p>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Label>LOP days</Label>
          <Input className="mt-1.5" value={lopDays} onChange={(e) => setLopDays(e.target.value)} />
        </div>
        <div>
          <Label>Overtime amount</Label>
          <Input
            className="mt-1.5"
            value={overtimeAmount}
            onChange={(e) => setOvertimeAmount(e.target.value)}
          />
        </div>
        <div>
          <Label>Other earning</Label>
          <Input
            className="mt-1.5"
            value={otherEarning}
            onChange={(e) => setOtherEarning(e.target.value)}
          />
        </div>
        <div>
          <Label>Other deduction</Label>
          <Input
            className="mt-1.5"
            value={otherDeduction}
            onChange={(e) => setOtherDeduction(e.target.value)}
          />
        </div>
      </div>

      <div className="rounded-xl border border-hrms-border bg-white p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="font-semibold text-hrms-navy">Salary price list</p>
          <p className="text-xs text-hrms-text-muted">
            Payable {preview.payableDays}/{preview.workingDays} days
            {preview.lop > 0 ? ` · LOP ${preview.lop}` : ''}
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[420px] text-left text-sm">
            <thead className="border-b border-hrms-border text-xs text-hrms-text-secondary">
              <tr>
                <th className="py-2 pr-3 font-medium">Component</th>
                <th className="py-2 pr-3 text-right font-medium">Full month</th>
                <th className="py-2 text-right font-medium">After LOP</th>
              </tr>
            </thead>
            <tbody>
              {preview.earnings.length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-4 text-hrms-text-muted">
                    No structure amounts configured.
                  </td>
                </tr>
              ) : (
                preview.earnings.map((row) => (
                  <tr key={row.id} className="border-b border-hrms-border/60">
                    <td className="py-2 pr-3 text-hrms-text-secondary">{row.label}</td>
                    <td className="py-2 pr-3 text-right tabular-nums">
                      {formatCurrency(row.full)}
                    </td>
                    <td className="py-2 text-right font-medium tabular-nums text-hrms-navy">
                      {formatCurrency(row.payable)}
                    </td>
                  </tr>
                ))
              )}
              {preview.ot > 0 ? (
                <tr className="border-b border-hrms-border/60">
                  <td className="py-2 pr-3 text-hrms-text-secondary">Overtime</td>
                  <td className="py-2 pr-3 text-right tabular-nums">—</td>
                  <td className="py-2 text-right font-medium tabular-nums text-hrms-navy">
                    {formatCurrency(preview.ot)}
                  </td>
                </tr>
              ) : null}
              {preview.earnExtra > 0 ? (
                <tr className="border-b border-hrms-border/60">
                  <td className="py-2 pr-3 text-hrms-text-secondary">Other earning</td>
                  <td className="py-2 pr-3 text-right tabular-nums">—</td>
                  <td className="py-2 text-right font-medium tabular-nums text-hrms-navy">
                    {formatCurrency(preview.earnExtra)}
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>

        {preview.lop > 0 ? (
          <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-800">
            LOP removes {formatCurrency(preview.lopDeduction)} from earnings (
            {formatCurrency(preview.structureGrossFull)} →{' '}
            {formatCurrency(preview.structureGrossPayable)}). After-LOP column already reflects
            this.
          </p>
        ) : null}

        <div className="mt-4">
          <p className="mb-2 font-semibold text-hrms-navy">Deductions</p>
          {preview.deductions.length === 0 ? (
            <p className="text-hrms-text-muted">No deductions for this preview.</p>
          ) : (
            <ul className="space-y-1.5">
              {preview.deductions.map((row) => (
                <li key={row.label} className="flex justify-between gap-3">
                  <span className="text-hrms-text-secondary">{row.label}</span>
                  <span className="tabular-nums font-medium text-hrms-danger">
                    −{formatCurrency(row.amount)}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {preview.lop > 0 ? (
            <p className="mt-2 text-xs text-hrms-text-muted">
              LOP line is the earnings reduction only; net uses After-LOP gross minus PF/ESI/PT/other.
            </p>
          ) : null}
        </div>

        <div className="mt-4 grid gap-3 border-t border-hrms-border pt-4 sm:grid-cols-3">
          <Metric label="Gross (after LOP)" value={formatCurrency(preview.gross)} />
          <Metric label="PF / ESI / PT / other" value={formatCurrency(preview.totalDeductions)} />
          <Metric label="Net pay" value={formatCurrency(preview.net)} emphasize />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          disabled={!preview.hasStructure}
          onClick={() => void runGenerate({})}
        >
          Generate / revise slip
        </Button>
        <Button
          type="button"
          disabled={updateState.isLoading || !preview.hasStructure}
          onClick={() => {
            void (async () => {
              if (!payslip) {
                await runGenerate({ markSalarySent: true })
                return
              }
              try {
                await updateStatus({ id: payslip.id, salaryPaymentStatus: 'SENT' }).unwrap()
                markAsPaid(employee.id)
                showToast('Salary marked as paid.')
                onChanged()
              } catch (error) {
                showToast(getApiErrorMessage(error, 'Could not mark salary paid.'))
              }
            })()
          }}
        >
          Mark salary paid
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={!payslip || updateState.isLoading}
          onClick={() => {
            if (!payslip) return
            void (async () => {
              try {
                await updateStatus({ id: payslip.id, epfStatus: 'SENT' }).unwrap()
                showToast('EPF marked sent.')
                onChanged()
              } catch (error) {
                showToast(getApiErrorMessage(error, 'Could not mark EPF sent.'))
              }
            })()
          }}
        >
          Mark EPF sent
        </Button>
      </div>
      {payslip ? (
        <p className="text-xs text-hrms-text-muted">
          Saved slip · Salary {prettyStatus(payslip.salaryPaymentStatus)} · EPF{' '}
          {prettyStatus(payslip.epfStatus)} · Net {formatCurrency(Number(payslip.net))} · LOP{' '}
          {Number(payslip.lopDays ?? 0)}
        </p>
      ) : null}
    </div>
  )
}

function Metric({
  label,
  value,
  emphasize,
}: {
  label: string
  value: string
  emphasize?: boolean
}) {
  return (
    <div className={cn('rounded-xl bg-hrms-page px-4 py-3', emphasize && 'bg-hrms-lavender')}>
      <p className="text-xs text-hrms-text-secondary">{label}</p>
      <p className="mt-1 text-lg font-semibold tabular-nums text-hrms-navy">{value}</p>
    </div>
  )
}

function LineBlock({
  title,
  rows,
}: {
  title: string
  rows: Array<{ code?: string; name?: string; amount?: number }>
}) {
  return (
    <div>
      <p className="mb-2 font-semibold text-hrms-navy">{title}</p>
      <ul className="space-y-1.5">
        {rows.length === 0 ? (
          <li className="text-hrms-text-muted">None</li>
        ) : (
          rows.map((row, index) => (
            <li key={`${row.code}-${index}`} className="flex justify-between gap-3">
              <span className="text-hrms-text-secondary">{row.name || row.code || 'Line'}</span>
              <span className="tabular-nums font-medium">{formatCurrency(Number(row.amount ?? 0))}</span>
            </li>
          ))
        )}
      </ul>
    </div>
  )
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-hrms-text-muted">{label}</dt>
      <dd className="mt-0.5 font-medium text-hrms-navy">{value}</dd>
    </div>
  )
}

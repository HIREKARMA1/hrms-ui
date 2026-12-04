import { useEffect, useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  useLazyListPayslipsQuery,
  useListPayslipsQuery,
} from '@/features/payroll/api/payrollApi'
import { getApiErrorMessage } from '@/services/api/errors'

import { formatInr } from '../utils/format'

type PayslipMoneyRow = {
  gross?: number | string | null
  net?: number | string | null
  employeeId?: string
  employee?: { id?: string }
}

type TrendPoint = { month: string; amount: number }

const MONTH_LABELS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const

function toNumber(value: unknown): number {
  const n = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(n) ? n : 0
}

function aggregatePayslips(items: PayslipMoneyRow[]) {
  let grossSalary = 0
  let netSalary = 0
  const employees = new Set<string>()

  for (const row of items) {
    grossSalary += toNumber(row.gross)
    netSalary += toNumber(row.net)
    const id = String(row.employeeId ?? row.employee?.id ?? '').trim()
    if (id) employees.add(id)
  }

  return {
    grossSalary,
    netSalary,
    totalDeductions: Math.max(0, grossSalary - netSalary),
    totalPayroll: netSalary,
    employeesIncluded: employees.size || items.length,
  }
}

function monthPeriods(count: number) {
  const now = new Date()
  const periods: Array<{ year: number; month: number; label: string }> = []
  for (let i = count - 1; i >= 0; i -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1)
    periods.push({
      year: date.getFullYear(),
      month: date.getMonth() + 1,
      label: MONTH_LABELS[date.getMonth()],
    })
  }
  return periods
}

export function MonthlyPayrollOverview() {
  const [period, setPeriod] = useState<'3m' | '6m'>('6m')
  const monthCount = period === '3m' ? 3 : 6
  const periods = useMemo(() => monthPeriods(monthCount), [monthCount])
  const current = periods[periods.length - 1]

  const currentQuery = useListPayslipsQuery(
    { year: current.year, month: current.month, page: 1, limit: 200 },
    { skip: !current },
  )

  const [triggerTrend] = useLazyListPayslipsQuery()
  const [trend, setTrend] = useState<TrendPoint[]>([])
  const [trendLoading, setTrendLoading] = useState(false)
  const [trendError, setTrendError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setTrendLoading(true)
    setTrendError(null)

    void (async () => {
      try {
        const points = await Promise.all(
          periods.map(async (slot) => {
            const data = await triggerTrend({
              year: slot.year,
              month: slot.month,
              page: 1,
              limit: 200,
            }).unwrap()
            const items = (data.items as PayslipMoneyRow[] | undefined) ?? []
            const summary = aggregatePayslips(items)
            return { month: slot.label, amount: summary.totalPayroll }
          }),
        )
        if (!cancelled) setTrend(points)
      } catch (error) {
        if (!cancelled) {
          setTrend([])
          setTrendError(getApiErrorMessage(error, 'Could not load payroll trend.'))
        }
      } finally {
        if (!cancelled) setTrendLoading(false)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [periods, triggerTrend])

  const metrics = useMemo(() => {
    const items = (currentQuery.data?.items as PayslipMoneyRow[] | undefined) ?? []
    return aggregatePayslips(items)
  }, [currentQuery.data])

  const isLoading = currentQuery.isLoading || currentQuery.isFetching
  const errorMessage = currentQuery.isError
    ? getApiErrorMessage(currentQuery.error, 'Could not load monthly payroll.')
    : null

  return (
    <Card className="border-border-soft shadow-sm">
      <CardHeader className="gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <CardTitle>Monthly Payroll Overview</CardTitle>
          <CardDescription>
            Live payslip totals for {current.label} {current.year}
            {currentQuery.data?.pagination &&
            typeof (currentQuery.data.pagination as { total?: number }).total === 'number'
              ? ` · ${(currentQuery.data.pagination as { total: number }).total} payslip(s)`
              : ''}
          </CardDescription>
        </div>
        <Select value={period} onValueChange={(value) => setPeriod(value as '3m' | '6m')}>
          <SelectTrigger className="w-full sm:w-[150px]">
            <SelectValue placeholder="Period" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="3m">Last 3 Months</SelectItem>
            <SelectItem value="6m">Last 6 Months</SelectItem>
          </SelectContent>
        </Select>
      </CardHeader>
      <CardContent className="space-y-5">
        {errorMessage ? (
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {errorMessage}
          </p>
        ) : null}

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <PayrollMetric
            label="Total Payroll"
            value={isLoading ? null : formatInr(metrics.totalPayroll)}
          />
          <PayrollMetric
            label="Gross Salary"
            value={isLoading ? null : formatInr(metrics.grossSalary)}
          />
          <PayrollMetric
            label="Net Salary"
            value={isLoading ? null : formatInr(metrics.netSalary)}
          />
          <PayrollMetric
            label="Total Deductions"
            value={isLoading ? null : formatInr(metrics.totalDeductions)}
          />
          <PayrollMetric
            label="Employees Included"
            value={isLoading ? null : String(metrics.employeesIncluded)}
          />
        </div>

        <div className="h-72 w-full min-w-0">
          {trendLoading && trend.length === 0 ? (
            <Skeleton className="h-full w-full rounded-xl" />
          ) : trendError && trend.length === 0 ? (
            <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-border-soft text-sm text-text-secondary">
              {trendError}
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trend}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E6EF" />
                <XAxis
                  dataKey="month"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#667085', fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#667085', fontSize: 12 }}
                  tickFormatter={(value: number) => {
                    if (value >= 100000) return `₹${Math.round(value / 100000) / 10}L`
                    if (value >= 1000) return `₹${Math.round(value / 100) / 10}k`
                    return `₹${value}`
                  }}
                />
                <Tooltip
                  formatter={(value) => [formatInr(Number(value)), 'Net payroll']}
                  contentStyle={{
                    borderRadius: 12,
                    border: '1px solid #E2E6EF',
                  }}
                />
                <Bar
                  dataKey="amount"
                  fill="#0F766E"
                  radius={[8, 8, 0, 0]}
                  maxBarSize={42}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

function PayrollMetric({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="rounded-xl border border-border-soft bg-muted-bg/50 px-3 py-3">
      <p className="text-xs font-medium text-text-secondary">{label}</p>
      {value == null ? (
        <Skeleton className="mt-1 h-5 w-20" />
      ) : (
        <p className="mt-1 text-base font-bold text-navy">{value}</p>
      )}
    </div>
  )
}

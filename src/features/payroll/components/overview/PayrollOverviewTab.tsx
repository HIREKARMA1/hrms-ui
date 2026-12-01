/**
 * Payroll dashboard: cycle metrics and alerts only (no employee table / run actions).
 */

import { useGetPayrollDashboardQuery } from '../../api/payrollApi'
import { usePayroll } from '../../hooks/usePayroll'
import { StatutoryTotals } from '../StatutoryTotals'
import { StatusCards } from '../StatusCards'
import { SummaryCards } from '../SummaryCards'
import { usePayrollFilters } from '../../hooks/usePayrollFilters'
import { payrollPathForTab } from '../../utils/payrollSectionRoutes'
import { payrollBaseFromPathname } from '../../utils/payrollModuleBasePath'
import { Link, useLocation } from 'react-router-dom'

export function PayrollOverviewTab() {
  const { employees, payrollMonth } = usePayroll()
  const filters = usePayrollFilters({ employees })
  const location = useLocation()
  const base = payrollBaseFromPathname(location.pathname)
  const [year, month] = payrollMonth.split('-').map(Number)
  const dashboardQuery = useGetPayrollDashboardQuery({ year, month })

  const counts = dashboardQuery.data?.counts

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-2xl border border-hrms-border bg-white p-5 shadow-sm">
        <h2 className="text-base font-semibold text-hrms-navy">Payroll dashboard</h2>
        <p className="mt-1 text-sm text-hrms-text-secondary">
          Cycle overview and pending work. Maintain individual salaries in{' '}
          <Link
            className="font-medium text-hrms-primary underline"
            to={payrollPathForTab('Employee Payroll', base)}
          >
            Employee Payroll
          </Link>
          .
        </p>
        {dashboardQuery.isLoading ? (
          <p className="mt-3 text-sm text-hrms-text-secondary">Loading dashboard…</p>
        ) : counts ? (
          <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <DashStat label="Missing structures" value={counts.missingStructures} />
            <DashStat label="Salary pending" value={counts.salaryPending} />
            <DashStat label="Salary sent" value={counts.salarySent} />
            <DashStat label="EPF pending" value={counts.epfPendingAfterSalarySent} />
            <DashStat label="ESI pending" value={counts.esiPendingAfterSalarySent} />
            <DashStat label="Variable awaiting approval" value={counts.variablePendingApproval} />
          </dl>
        ) : null}
      </div>
      <SummaryCards />
      <StatusCards activeStatus={filters.statusCardFilter} onToggle={filters.toggleStatusCard} />
      <StatutoryTotals />
    </div>
  )
}

function DashStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl bg-hrms-page px-4 py-3">
      <dt className="text-xs text-hrms-text-secondary">{label}</dt>
      <dd className="mt-1 text-xl font-semibold tabular-nums text-hrms-navy">{value}</dd>
    </div>
  )
}

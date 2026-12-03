/**
 * Four summary stat cards computed from the live employee list.
 * Used at the top of the Overview tab panel on PayrollPage.
 */

import { IndianRupee, MinusCircle, Users, Wallet } from 'lucide-react'
import { useLocation } from 'react-router-dom'

import { OverviewStatLink } from '@/components/navigation/OverviewStatLink'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

import { usePayroll } from '../hooks/usePayroll'
import { payrollSummaryStatPath, type PayrollSummaryStatKey } from '../utils/payrollOverviewStatLinks'
import { payrollBaseFromPathname } from '../utils/payrollModuleBasePath'
import { formatCurrency } from '../utils/formatCurrency'

const items = [
  { key: 'employees' as const, label: 'Employees', icon: Users, tint: 'bg-hrms-lavender text-hrms-primary' },
  { key: 'gross' as const, label: 'Total gross pay', icon: Wallet, tint: 'bg-hrms-info/10 text-hrms-info' },
  { key: 'deductions' as const, label: 'Total deductions', icon: MinusCircle, tint: 'bg-hrms-warning/10 text-hrms-warning' },
  { key: 'net' as const, label: 'Total net pay', icon: IndianRupee, tint: 'bg-hrms-success/10 text-hrms-success' },
]

export function SummaryCards() {
  const { summary } = usePayroll()
  const base = payrollBaseFromPathname(useLocation().pathname)
  const values = {
    employees: String(summary.employeeCount),
    gross: formatCurrency(summary.totalGross),
    deductions: formatCurrency(summary.totalDeductions),
    net: formatCurrency(summary.totalNet),
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((item) => {
        const Icon = item.icon
        const to = payrollSummaryStatPath(base, item.key as PayrollSummaryStatKey)
        const card = (
          <Card className={cn('transition-shadow hover:shadow-md')}>
            <CardContent className="flex items-start justify-between gap-3 p-5">
              <div>
                <p className="text-sm font-medium text-hrms-text-secondary">{item.label}</p>
                <p className="mt-2 text-3xl font-bold tracking-tight text-hrms-navy">
                  {values[item.key]}
                </p>
              </div>
              <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${item.tint}`}>
                <Icon className="h-5 w-5" aria-hidden />
              </div>
            </CardContent>
          </Card>
        )
        return (
          <OverviewStatLink
            key={item.key}
            to={to}
            className="block cursor-pointer rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hrms-primary focus-visible:ring-offset-2"
            aria-label={`${item.label}: ${values[item.key]}. Open Employee Payroll`}
          >
            {card}
          </OverviewStatLink>
        )
      })}
    </div>
  )
}
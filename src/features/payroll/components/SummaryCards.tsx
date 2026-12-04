/**
 * Four summary stat cards computed from the live employee list.
 * Used at the top of the Overview tab panel on PayrollPage.
 */

import { IndianRupee, MinusCircle, Users, Wallet } from 'lucide-react'

import { Card, CardContent } from '@/components/ui/card'

import { usePayroll } from '../hooks/usePayroll'
import { formatCurrency } from '../utils/formatCurrency'

const items = [
  { key: 'employees', label: 'Employees', icon: Users, tint: 'bg-hrms-lavender text-hrms-primary' },
  { key: 'gross', label: 'Total gross pay', icon: Wallet, tint: 'bg-hrms-info/10 text-hrms-info' },
  { key: 'deductions', label: 'Total deductions', icon: MinusCircle, tint: 'bg-hrms-warning/10 text-hrms-warning' },
  { key: 'net', label: 'Total net pay', icon: IndianRupee, tint: 'bg-hrms-success/10 text-hrms-success' },
] as const

export function SummaryCards() {
  const { summary } = usePayroll()
  const values = {
    employees: String(summary.employeeCount),
    gross: formatCurrency(summary.totalGross),
    deductions: formatCurrency(summary.totalDeductions),
    net: formatCurrency(summary.totalNet),
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      {items.map((item) => {
        const Icon = item.icon
        return (
          <Card key={item.key} className="min-w-0 overflow-hidden">
            <CardContent className="flex items-start justify-between gap-2 p-3.5 sm:gap-3 sm:p-5">
              <div className="min-w-0 flex-1">
                <p className="text-[12px] font-medium leading-snug text-hrms-text-secondary sm:text-sm">
                  {item.label}
                </p>
                <p className="mt-1.5 break-words text-[22px] font-bold leading-none text-hrms-navy sm:mt-2 sm:text-3xl sm:tracking-tight">
                  {values[item.key]}
                </p>
              </div>
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl sm:h-11 sm:w-11 ${item.tint}`}
              >
                <Icon className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden />
              </div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}

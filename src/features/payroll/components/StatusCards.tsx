/**
 * Payment-status summary cards on Payroll Overview — deep-link to Employee Payroll with ?status=.
 */

import { AlertTriangle, CheckCircle2, Clock3, PauseCircle } from 'lucide-react'

import { OverviewStatLink } from '@/components/navigation/OverviewStatLink'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

import { usePayroll } from '../hooks/usePayroll'
import type { PaymentStatus } from '../types/payroll'
import { payrollPaymentStatusStatPath } from '../utils/payrollStatusQuery'

type StatusCardsProps = {
  linkBase: string
}

const statusMeta: Record<
  PaymentStatus,
  { icon: typeof CheckCircle2; tile: string }
> = {
  Paid: { icon: CheckCircle2, tile: 'bg-hrms-success/10 text-hrms-success' },
  Pending: { icon: Clock3, tile: 'bg-hrms-warning/10 text-hrms-warning' },
  Failed: { icon: AlertTriangle, tile: 'bg-hrms-danger/10 text-hrms-danger' },
  'On Hold': { icon: PauseCircle, tile: 'bg-hrms-muted-bg text-hrms-text-secondary' },
}

export function StatusCards({ linkBase }: StatusCardsProps) {
  const { summary } = usePayroll()

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {(Object.keys(statusMeta) as PaymentStatus[]).map((status) => {
        const meta = statusMeta[status]
        const Icon = meta.icon
        const count = summary.statusCounts[status]
        const to = payrollPaymentStatusStatPath(linkBase, status)
        const card = (
          <Card className={cn('transition-shadow hover:shadow-md')}>
            <CardContent className="flex items-start justify-between gap-3 p-5">
              <div>
                <p className="text-sm font-medium text-hrms-text-secondary">{status}</p>
                <p className="mt-2 text-2xl font-bold tabular-nums text-hrms-navy">{count}</p>
              </div>
              <div
                className={cn(
                  'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl',
                  meta.tile,
                )}
              >
                <Icon className="h-5 w-5" aria-hidden />
              </div>
            </CardContent>
          </Card>
        )
        return (
          <OverviewStatLink
            key={status}
            to={to}
            className="block cursor-pointer rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hrms-primary focus-visible:ring-offset-2"
            aria-label={`${status}: ${count}. Open Employee Payroll filtered by ${status}`}
          >
            {card}
          </OverviewStatLink>
        )
      })}
    </div>
  )
}
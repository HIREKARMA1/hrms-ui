import {
  BadgeCheck,
  Hourglass,
  UserPlus,
  UserX,
  UsersRound,
} from 'lucide-react'
import { useLocation } from 'react-router-dom'

import { OverviewStatLink } from '@/components/navigation/OverviewStatLink'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { adminWorkspaceFromPath } from '@/features/rbac/utils/adminWorkspaceFromPath'
import { cn } from '@/lib/utils'

import {
  useGetNewJoinersQuery,
  useGetOnProbationEmployeesQuery,
  useGetTerminatedEmployeesQuery,
} from '../api/employeeDashboardApi'
import { useEmployeeSummary } from '../hooks/useEmployeeSummary'
import {
  workforceExtendedStatPath,
  type WorkforceExtendedStatId,
} from '../utils/employeeOverviewStatLinks'

/**
 * Workforce count cards from GET /dashboard/summary and dedicated list totals.
 */
export function WorkforceExtendedStats() {
  const linkBase = adminWorkspaceFromPath(useLocation().pathname) ?? undefined
  const { summary, isLoading: summaryLoading } = useEmployeeSummary()
  const newJoinersQuery = useGetNewJoinersQuery({ page: 1, limit: 1 })
  const probationQuery = useGetOnProbationEmployeesQuery({ page: 1, limit: 1 })
  const terminatedQuery = useGetTerminatedEmployeesQuery({ page: 1, limit: 1 })

  const pathFor = (id: WorkforceExtendedStatId) =>
    linkBase ? workforceExtendedStatPath(linkBase, id) : undefined

  const cards: {
    id: WorkforceExtendedStatId
    label: string
    value: number
    icon: typeof UsersRound
    loading: boolean
  }[] = [
    {
      id: 'total',
      label: 'Total Employees',
      value: summary?.totalEmployees ?? 0,
      icon: UsersRound,
      loading: summaryLoading,
    },
    {
      id: 'active',
      label: 'Active Employees',
      value: summary?.activeEmployees ?? 0,
      icon: BadgeCheck,
      loading: summaryLoading,
    },
    {
      id: 'inactive',
      label: 'Inactive Employees',
      value: summary?.inactiveEmployees ?? 0,
      icon: UserX,
      loading: summaryLoading,
    },
    {
      id: 'newJoiners',
      label: 'New Joiners This Month',
      value: newJoinersQuery.data?.pagination.total ?? 0,
      icon: UserPlus,
      loading: newJoinersQuery.isLoading,
    },
    {
      id: 'probation',
      label: 'Employees on Probation',
      value:
        probationQuery.data?.pagination.total ?? summary?.probationEmployees ?? 0,
      icon: Hourglass,
      loading: probationQuery.isLoading || summaryLoading,
    },
    {
      id: 'terminated',
      label: 'Terminated Employees',
      value:
        terminatedQuery.data?.pagination.total ?? summary?.inactiveEmployees ?? 0,
      icon: UserX,
      loading: terminatedQuery.isLoading || summaryLoading,
    },
  ]

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {cards.map((card) => {
        const Icon = card.icon
        const to = pathFor(card.id)
        const inner = (
          <Card
            className={cn('border-border-soft shadow-sm', to && 'transition-shadow hover:shadow-md')}
          >
            <CardContent className="flex items-center gap-4 p-5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-500/10 text-brand-500">
                <Icon className="h-5 w-5" strokeWidth={1.9} />
              </div>
              <div className="min-w-0">
                <p className="text-sm text-text-secondary">{card.label}</p>
                {card.loading ? (
                  <Skeleton className="mt-1 h-7 w-12" />
                ) : (
                  <p className="text-2xl font-bold tabular-nums text-navy">{card.value}</p>
                )}
              </div>
            </CardContent>
          </Card>
        )
        if (!to) {
          return <div key={card.id}>{inner}</div>
        }
        return (
          <OverviewStatLink
            key={card.id}
            to={to}
            className="block cursor-pointer rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
            aria-label={`${card.label}: ${card.value}. Open related section`}
          >
            {inner}
          </OverviewStatLink>
        )
      })}
    </div>
  )
}
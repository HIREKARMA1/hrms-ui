import {
  BadgeCheck,
  Hourglass,
  UserPlus,
  UserX,
  UsersRound,
} from 'lucide-react'
import { OverviewStatLink } from '@/components/navigation/OverviewStatLink'

import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  EMP_MOBILE_CARD_FLAT,
  EMP_MOBILE_MUTED,
} from '@/features/employee/components/mobile/employeeMobileUi'
import { useOptionalRbacSession } from '@/features/rbac/hooks/useRbacSession'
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

const STAT_LINK_CLASS =
  'block cursor-pointer rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] focus-visible:ring-offset-2'
const STAT_CARD_INTERACTIVE =
  'border-[#E2E6EF] shadow-sm transition-[box-shadow,border-color,background-color] duration-200 hover:border-[#14B8A6]/55 hover:bg-[#CCFBF1]/30 hover:shadow-md'

/**
 * Additive workforce cards. Live headcount / probation / terminated / new joiners.
 * Mobile uses dashboard-style stacked cards (label / value / hint).
 */
export function WorkforceExtendedStats() {
  const prefix = useOptionalRbacSession()?.routePrefix
  const linkBase =
    prefix === '/hradmin' || prefix === '/superadmin' ? prefix : undefined
  const { summary, isLoading: summaryLoading } = useEmployeeSummary()
  const newJoinersQuery = useGetNewJoinersQuery({ page: 1, limit: 1 })
  const probationQuery = useGetOnProbationEmployeesQuery({ page: 1, limit: 1 })
  const terminatedQuery = useGetTerminatedEmployeesQuery({ page: 1, limit: 1 })

  const cards: Array<{
    id: WorkforceExtendedStatId
    label: string
    value: number
    hint: string
    icon: typeof UsersRound
    loading: boolean
    mobileDuplicate: boolean
  }> = [
    {
      id: 'total',
      label: 'Total Employees',
      value: summary?.totalEmployees ?? 0,
      hint: 'all records',
      icon: UsersRound,
      loading: summaryLoading,
      mobileDuplicate: true,
    },
    {
      id: 'active',
      label: 'Active Employees',
      value: summary?.activeEmployees ?? 0,
      hint: 'currently active',
      icon: BadgeCheck,
      loading: summaryLoading,
      mobileDuplicate: true,
    },
    {
      id: 'inactive',
      label: 'Inactive Employees',
      value: summary?.inactiveEmployees ?? 0,
      hint: 'not active',
      icon: UserX,
      loading: summaryLoading,
      mobileDuplicate: false,
    },
    {
      id: 'newJoiners',
      label: 'New Joiners This Month',
      value: newJoinersQuery.data?.pagination.total ?? 0,
      hint: 'this month',
      icon: UserPlus,
      loading: newJoinersQuery.isLoading,
      mobileDuplicate: false,
    },
    {
      id: 'probation',
      label: 'Employees on Probation',
      value:
        probationQuery.data?.pagination.total ??
        summary?.probationEmployees ??
        0,
      hint: 'probation',
      icon: Hourglass,
      loading: probationQuery.isLoading && summaryLoading,
      mobileDuplicate: false,
    },
    {
      id: 'terminated',
      label: 'Terminated Employees',
      value:
        terminatedQuery.data?.pagination.total ??
        summary?.inactiveEmployees ??
        0,
      hint: 'terminated',
      icon: UserX,
      loading: terminatedQuery.isLoading && summaryLoading,
      mobileDuplicate: false,
    },
  ]

  const mobileCards = cards.filter((card) => !card.mobileDuplicate)

  return (
    <>
      <div className="grid grid-cols-2 gap-3 lg:hidden">
        {mobileCards.map((card) => {
          const to = linkBase ? workforceExtendedStatPath(linkBase, card.id) : undefined
          const body = (
            <>
              <p className={EMP_MOBILE_MUTED}>{card.label}</p>
              {card.loading ? (
                <Skeleton className="mt-1.5 h-7 w-12" />
              ) : (
                <p className="mt-1.5 truncate text-[22px] font-bold leading-none tracking-tight text-[#17213A]">
                  {card.value}
                </p>
              )}
              <p className={cn(EMP_MOBILE_MUTED, 'mt-1.5')}>{card.hint}</p>
            </>
          )

          if (!to) {
            return (
              <div
                key={card.label}
                className={cn(
                  EMP_MOBILE_CARD_FLAT,
                  'flex min-h-[104px] flex-col justify-center px-3.5 py-3.5',
                )}
              >
                {body}
              </div>
            )
          }

          return (
            <OverviewStatLink
              key={card.label}
              to={to}
              aria-label={`${card.label}: ${card.value}. Open related directory view`}
              className={cn(
                EMP_MOBILE_CARD_FLAT,
                'flex min-h-[104px] cursor-pointer flex-col justify-center px-3.5 py-3.5 no-underline transition-shadow duration-200 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] focus-visible:ring-offset-2',
              )}
            >
              {body}
            </OverviewStatLink>
          )
        })}
      </div>

      <div className="hidden gap-4 sm:grid-cols-2 xl:grid-cols-4 lg:grid">
        {cards.map((card) => {
          const Icon = card.icon
          const to = linkBase ? workforceExtendedStatPath(linkBase, card.id) : undefined
          const cardNode = (
            <Card className={cn(to ? STAT_CARD_INTERACTIVE : 'border-border-soft shadow-sm')}>
              <CardContent className="flex items-center gap-4 p-5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-500/10 text-brand-500" aria-hidden="true">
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
            return <div key={card.label}>{cardNode}</div>
          }

          return (
            <OverviewStatLink
              key={card.label}
              to={to}
              className={STAT_LINK_CLASS}
              aria-label={`${card.label}: ${card.value}. Open related directory view`}
            >
              {cardNode}
            </OverviewStatLink>
          )
        })}
      </div>
    </>
  )
}

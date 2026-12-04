/**
 * Four-up stat cards with icon tiles and tone tints for leave tabs.
 * Tight margin below avoids a gap before filter rows.
 */

import type { LucideIcon } from 'lucide-react'

import { OverviewStatLink } from '@/components/navigation/OverviewStatLink'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

export type LeaveStatTone = 'neutral' | 'primary' | 'warning' | 'success' | 'danger'

export type LeaveStatItem = {
  label: string
  value: string
  detail?: string
  icon: LucideIcon
  tone: LeaveStatTone
  /** Optional deep link for overview chrome tiles. */
  to?: string
}

const toneTile: Record<LeaveStatTone, string> = {
  neutral: 'bg-hrms-muted-bg text-hrms-text-secondary',
  primary: 'bg-hrms-lavender text-hrms-primary',
  warning: 'bg-hrms-warning/10 text-hrms-warning',
  success: 'bg-hrms-success/10 text-hrms-success',
  danger: 'bg-hrms-danger/10 text-hrms-danger',
}

type LeaveStatGridProps = {
  items: LeaveStatItem[]
  loading?: boolean
  chrome?: 'default' | 'overview'
  /** Max cards to render (default 4 for tab summaries; employee dashboard may pass more). */
  itemLimit?: number
  /** Skeleton placeholders while loading (defaults to min(itemLimit, 4)). */
  skeletonCount?: number
}

function LeaveStatGridSkeleton({
  overview,
  count,
}: {
  overview?: boolean
  count: number
}) {
  const cardClass = overview
    ? 'rounded-[14px] border border-[#E2E6EF] bg-white shadow-none'
    : 'rounded-2xl border-border-soft shadow-sm'
  return (
    <div
      className={cn(
        'grid gap-4',
        overview ? 'grid-cols-1 min-[520px]:grid-cols-2 min-[980px]:grid-cols-4' : 'sm:grid-cols-2 xl:grid-cols-4',
      )}
      aria-busy="true"
      aria-label="Loading summary"
    >
      {Array.from({ length: count }, (_, key) => (
        <Card key={key} className={cardClass}>
          <CardContent className="flex items-start justify-between gap-3 p-5">
            <div className="min-w-0 flex-1 space-y-2">
              <div className="h-4 w-24 animate-pulse rounded bg-[#EEF0F6] motion-reduce:animate-none" />
              <div className="h-8 w-16 animate-pulse rounded bg-[#EEF0F6] motion-reduce:animate-none" />
            </div>
            <div className="h-9 w-9 shrink-0 animate-pulse rounded-[10px] bg-[#EEF0F6] motion-reduce:animate-none" />
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

export function LeaveStatGrid({
  items,
  loading = false,
  chrome = 'default',
  itemLimit = 4,
  skeletonCount,
}: LeaveStatGridProps) {
  const overview = chrome === 'overview'
  const limit = Math.max(1, itemLimit)
  const visibleItems = items.slice(0, limit)
  const skeletons = skeletonCount ?? Math.min(limit, 4)

  if (loading) {
    return <LeaveStatGridSkeleton overview={overview} count={skeletons} />
  }

  if (overview) {
    return (
      <div className="grid grid-cols-1 gap-4 min-[520px]:grid-cols-2 min-[980px]:grid-cols-4">
        {visibleItems.map((item) => {
          const Icon = item.icon
          const article = (
            <article
              className={cn(
                'rounded-[14px] border border-[#E2E6EF] bg-white p-5',
                item.to && 'transition-shadow hover:shadow-md',
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <p className="text-[13px] font-medium text-[#667085]">{item.label}</p>
                <div
                  className={cn(
                    'flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px]',
                    toneTile[item.tone],
                  )}
                >
                  <Icon className="h-[18px] w-[18px]" aria-hidden />
                </div>
              </div>
              <p className="mt-3 text-[30px] font-bold leading-none tracking-[-0.02em] text-[#17213A] tabular-nums">
                {item.value}
              </p>
              {item.detail ? (
                <p className="mt-2 text-[12.5px] leading-snug text-[#98A2B3]">{item.detail}</p>
              ) : null}
            </article>
          )
          if (!item.to) {
            return <div key={item.label}>{article}</div>
          }
          return (
            <OverviewStatLink
              key={item.label}
              to={item.to}
              className="block cursor-pointer rounded-[14px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] focus-visible:ring-offset-2"
              aria-label={`${item.label}: ${item.value}. Open related section`}
            >
              {article}
            </OverviewStatLink>
          )
        })}
      </div>
    )
  }

  const colClass = visibleItems.length < 4 ? 'xl:grid-cols-3' : 'xl:grid-cols-4'

  return (
    <div className={cn('grid gap-4 sm:grid-cols-2', colClass)}>
      {visibleItems.map((item) => {
        const Icon = item.icon
        return (
          <Card key={item.label} className="rounded-2xl border-border-soft bg-white shadow-sm">
            <CardContent className="flex items-start justify-between gap-3 p-5">
              <div className="min-w-0">
                <p className="text-sm font-medium text-hrms-text-secondary">{item.label}</p>
                <p className="mt-2 text-2xl font-bold tabular-nums text-hrms-navy">{item.value}</p>
                {item.detail ? <p className="mt-1 text-xs text-hrms-text-secondary">{item.detail}</p> : null}
              </div>
              <div className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-xl', toneTile[item.tone])}>
                <Icon className="h-5 w-5" aria-hidden />
              </div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
